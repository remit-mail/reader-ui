/**
 * A composer opens a draft from the browser's copy of it. That copy stayed as
 * it was first read, so a draft that was opened again missed the file that had
 * just been attached.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, it, mock } from "node:test";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { act, createElement, useState } from "react";
import { createShellQueryClient } from "../../shell/query-client";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockDraftFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

Object.defineProperty(Range.prototype, "getBoundingClientRect", {
	configurable: true,
	value: () => ({ top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 }),
});

const AUTOSAVE_MS = 2200;
const POLL_INTERVAL_MS = 2000;
const DRAFT_ID = "draft-1";
const OTHER_DRAFT_ID = "draft-2";
const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

interface StoredFile {
	outboxAttachmentId: string;
	filename: string;
	state: string;
}

let harness: DomHarness;
let http: HttpMock;
let files: StoredFile[];
let status: string;
let htmlBody: string;
let reads: number;
/** Holds an answer back until the test lets it go; only the second read waits. */
let hold: { complete?: Promise<void>; read?: Promise<void> };
let setOpen: (isOpen: boolean) => void;
/** Opens another draft in the composer that is on screen, as a click in Drafts does. */
let switchTo: (outboxMessageId: string) => Promise<void>;

beforeEach(() => {
	hold = {};
	htmlBody = "";
	reads = 0;
});

afterEach(() => {
	harness.close();
	http.restore();
	mock.restoreAll();
});

const stored = () => ({
	outboxMessageId: DRAFT_ID,
	accountId: account.accountId,
	toAddresses: ["friend@example.com"],
	ccAddresses: [],
	bccAddresses: [],
	subject: "Lunch",
	textBody: "Saved text",
	htmlBody,
	references: [],
	attachments: files.map((file) => ({
		...file,
		contentId: `${file.outboxAttachmentId}@remit`,
		contentType: "image/png",
		contentUrl: `https://content.test/${file.outboxAttachmentId}?read=${reads}`,
	})),
	status,
	updatedAt: 7,
});

const Composer = () => {
	const [isOpen, set] = useState(true);
	const [outboxMessageId, setOutboxMessageId] = useState(DRAFT_ID);
	setOpen = (next) => act(() => set(next));
	switchTo = async (next) => {
		act(() => setOutboxMessageId(next));
		await harness.wait(100);
	};
	if (!isOpen) return null;
	return createElement(ComposeForm, {
		mode: "new",
		account,
		outboxMessageId,
		onDraftCreated: () => undefined,
		onClose: () => set(false),
	});
};

const open = async (): Promise<void> => {
	http = mockDraftFetch(async (call) => {
		if (call.path.endsWith("/config")) return { accounts: [account] };
		if (call.url.startsWith("https://upload.test")) return {};
		if (call.url.startsWith("https://content.test"))
			return call.url.endsWith("?read=1")
				? new Response("", {
						status: 403,
						headers: { "x-remit-403-reason": "expired" },
					})
				: new Response(new Uint8Array([0x89]));
		if (call.path.endsWith(`/${OTHER_DRAFT_ID}`))
			return {
				...stored(),
				outboxMessageId: OTHER_DRAFT_ID,
				subject: "Dinner",
				attachments: [],
			};
		if (call.path.endsWith("/send")) status = "sending";
		if (call.path.endsWith("/attachments")) {
			const file = {
				outboxAttachmentId: "file-1",
				filename: String(call.body?.filename),
				state: "Pending",
			};
			files = [...files, file];
			return {
				...file,
				uploadUrl: "https://upload.test/file-1",
				uploadExpiresAt: Math.floor(Date.now() / 1000) + 900,
			};
		}
		if (call.path.endsWith("/complete")) {
			await hold.complete;
			files = files.map((file) => ({ ...file, state: "Stored" }));
			return files[0];
		}
		if (call.method === "PATCH") {
			status = "draft";
			const kept = call.body?.attachmentIds;
			if (Array.isArray(kept))
				files = files.filter((file) => kept.includes(file.outboxAttachmentId));
		}
		if (call.method !== "GET") return stored();
		reads += 1;
		const answer = stored();
		if (reads === 2) await hold.read;
		return answer;
	});
	harness = createDomHarness({ queryClient: createShellQueryClient(false) });
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(ComposeProvider, null, createElement(Composer)),
		}),
	);
	await harness.wait(100);
};

const held = () => {
	let release = (): void => undefined;
	const until = new Promise<void>((resolve) => {
		release = resolve;
	});
	return { until, release };
};

const attach = (): void => {
	const input = harness.query<HTMLInputElement>('input[type="file"]');
	assert.ok(input);
	Object.defineProperty(input, "files", {
		value: [new File(["%PDF"], "minutes.pdf", { type: "application/pdf" })],
	});
	harness.dispatch(input, new window.Event("change", { bubbles: true }));
};

const reopen = async (): Promise<void> => {
	setOpen(false);
	setOpen(true);
	await harness.wait(100);
};

const rows = () =>
	harness
		.queryAll("[data-testid=compose-attachment]")
		.map((row) => [
			row.querySelector("bdi")?.textContent,
			row.getAttribute("data-state"),
		]);

it("shows a file that was attached before the draft was closed", async () => {
	files = [];
	status = "draft";
	await open();
	attach();
	await harness.waitFor(
		() => rows()[0]?.[1] === "attached",
		"the file is stored",
	);

	await reopen();

	assert.deepEqual(rows(), [["minutes.pdf", "attached"]]);
});

it("opens a draft that is written to while it is read", async () => {
	files = [];
	status = "draft";
	await open();
	const complete = held();
	const read = held();
	hold = { complete: complete.until, read: read.until };
	attach();
	await harness.waitFor(
		() => http.calls.some((call) => call.path.endsWith("/complete")),
		"the file is almost stored",
	);

	await reopen();
	complete.release();
	await harness.wait(50);
	read.release();
	await harness.wait(100);

	assert.equal(
		harness.query<HTMLInputElement>("[data-subject-field]")?.value,
		"Lunch",
	);
	assert.deepEqual(rows(), [["minutes.pdf", "attached"]]);
});

it("opens a draft that is written to as its read is answered", async () => {
	files = [];
	status = "draft";
	await open();
	const complete = held();
	const read = held();
	hold = { complete: complete.until, read: read.until };
	attach();
	await harness.waitFor(
		() => http.calls.some((call) => call.path.endsWith("/complete")),
		"the file is almost stored",
	);

	await reopen();
	read.release();
	complete.release();

	await harness.waitFor(
		() =>
			harness.query<HTMLInputElement>("[data-subject-field]")?.value ===
			"Lunch",
		"the draft is in the composer",
	);
	assert.deepEqual(rows(), [["minutes.pdf", "attached"]]);
});

it("shows a picture when the draft is saved while its link is renewed", async () => {
	mock.method(URL, "createObjectURL", () => "blob:picture");
	mock.method(URL, "revokeObjectURL", () => undefined);
	files = [
		{ outboxAttachmentId: "file-1", filename: "chart.png", state: "Stored" },
	];
	status = "draft";
	htmlBody = '<p>Saved text</p><img src="cid:file-1@remit">';
	const read = held();
	hold = { read: read.until };
	await open();
	await harness.waitFor(() => reads === 2, "the link is being renewed", 10_000);
	const subject = harness.query("[data-subject-field]");
	assert.ok(subject);
	harness.type(subject, "Dinner");
	await harness.wait(AUTOSAVE_MS);
	assert.ok(http.calls.some((call) => call.method === "PATCH"));

	read.release();

	await harness.waitFor(
		() => harness.query('img[src="blob:picture"]') !== null,
		"the picture is on screen",
	);
});

it("does not show a file that was removed before the draft was closed", async () => {
	files = [
		{ outboxAttachmentId: "file-1", filename: "minutes.pdf", state: "Stored" },
	];
	status = "draft";
	await open();
	harness.click(harness.byLabel("Remove minutes.pdf"));
	await harness.waitFor(() => files.length === 0, "the file is gone");

	await reopen();

	assert.deepEqual(rows(), []);
});

it("shows the file that another device added, and leaves it when one is removed here", async () => {
	files = [
		{ outboxAttachmentId: "file-1", filename: "minutes.pdf", state: "Stored" },
	];
	status = "draft";
	await open();
	setOpen(false);
	files = [
		...files,
		{ outboxAttachmentId: "file-2", filename: "plan.pdf", state: "Stored" },
	];
	setOpen(true);
	await harness.wait(100);
	assert.deepEqual(rows(), [
		["minutes.pdf", "attached"],
		["plan.pdf", "attached"],
	]);

	files = [
		...files,
		{ outboxAttachmentId: "file-3", filename: "budget.pdf", state: "Stored" },
	];
	harness.click(harness.byLabel("Remove minutes.pdf"));
	await harness.waitFor(
		() => http.calls.some((call) => call.method === "PATCH"),
		"the removal",
	);

	assert.deepEqual(
		files.map(({ filename }) => filename),
		["plan.pdf", "budget.pdf"],
	);
	assert.equal(
		http.calls.find((call) => call.method === "PATCH")?.headers["if-match"],
		"7",
	);
});

it("shows the server's files when another draft was opened in between", async () => {
	files = [
		{ outboxAttachmentId: "file-1", filename: "minutes.pdf", state: "Stored" },
	];
	status = "draft";
	await open();
	assert.deepEqual(rows(), [["minutes.pdf", "attached"]]);

	await switchTo(OTHER_DRAFT_ID);
	assert.equal(
		harness.query<HTMLInputElement>("[data-subject-field]")?.value,
		"Dinner",
	);
	assert.deepEqual(rows(), []);
	files = [
		{ outboxAttachmentId: "file-2", filename: "plan.pdf", state: "Stored" },
	];
	await switchTo(DRAFT_ID);

	assert.deepEqual(rows(), [["plan.pdf", "attached"]]);
});

it("goes on with a file that was uploading when the draft was closed", async () => {
	files = [];
	status = "draft";
	await open();
	const complete = held();
	hold = { complete: complete.until };
	attach();
	await harness.waitFor(
		() => http.calls.some((call) => call.path.endsWith("/complete")),
		"the file is almost stored",
	);

	await reopen();
	assert.deepEqual(rows(), [["minutes.pdf", "uploading"]]);

	complete.release();
	await harness.waitFor(
		() => rows()[0]?.[1] === "attached",
		"the file is stored",
	);
});

it("watches a failed message that is sent again until it settles", async () => {
	files = [];
	status = "failed";
	await open();
	harness.click(harness.byText("button", "Send"));
	await harness.waitFor(() => status === "sending", "the send went out");
	const before = reads;

	await harness.wait(POLL_INTERVAL_MS + 200);

	assert.ok(reads > before);
});
