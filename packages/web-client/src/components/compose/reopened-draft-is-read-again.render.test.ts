/**
 * A composer opens a draft from the browser's copy of it. That copy stayed as
 * it was first read, so a draft that was opened again missed the file that had
 * just been attached.
 */

import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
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
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const POLL_INTERVAL_MS = 2000;
const DRAFT_ID = "draft-1";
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
let setOpen: (isOpen: boolean) => void;

afterEach(() => {
	harness.close();
	http.restore();
});

const stored = () => ({
	outboxMessageId: DRAFT_ID,
	accountId: account.accountId,
	toAddresses: ["friend@example.com"],
	ccAddresses: [],
	bccAddresses: [],
	subject: "Lunch",
	textBody: "Saved text",
	references: [],
	attachments: files,
	status,
});

const Composer = () => {
	const [isOpen, set] = useState(true);
	setOpen = (next) => act(() => set(next));
	if (!isOpen) return null;
	return createElement(ComposeForm, {
		mode: "new",
		account,
		outboxMessageId: DRAFT_ID,
		onDraftCreated: () => undefined,
		onClose: () => set(false),
	});
};

const open = async (): Promise<void> => {
	http = mockFetch((call) => {
		if (call.path.endsWith("/config")) return { accounts: [account] };
		if (call.url.startsWith("https://upload.test")) return {};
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
			files = files.map((file) => ({ ...file, state: "Stored" }));
			return files[0];
		}
		if (call.method === "PATCH") {
			status = "draft";
			const kept = call.body?.attachmentIds;
			if (Array.isArray(kept))
				files = files.filter((file) => kept.includes(file.outboxAttachmentId));
		}
		return stored();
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
	const input = harness.query<HTMLInputElement>('input[type="file"]');
	assert.ok(input);
	Object.defineProperty(input, "files", {
		value: [new File(["%PDF"], "minutes.pdf", { type: "application/pdf" })],
	});
	harness.dispatch(input, new window.Event("change", { bubbles: true }));
	await harness.waitFor(
		() => rows()[0]?.[1] === "attached",
		"the file is stored",
	);

	await reopen();

	assert.deepEqual(rows(), [["minutes.pdf", "attached"]]);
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

it("watches a failed message that is sent again until it settles", async () => {
	files = [];
	status = "failed";
	await open();
	harness.click(harness.byText("button", "Send"));
	await harness.waitFor(() => status === "sending", "the send went out");
	const reads = () =>
		http.calls.filter(
			(call) => call.method === "GET" && call.path.endsWith(DRAFT_ID),
		).length;
	const before = reads();

	await harness.wait(POLL_INTERVAL_MS + 200);

	assert.ok(reads() > before);
});
