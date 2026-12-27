/**
 * What can go wrong between Forward and Send while the files of the original are
 * added to the draft (remit-mail/reader#1910). Asserted on the mail that the
 * server has when it is sent, because that is what the receiver gets: every file
 * once, unless the person knew that it stays behind and took it out.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import type {
	RemitImapAccountResponse,
	RemitImapDescribeMessageResponse,
	RemitImapOutboxAttachmentResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { act, createElement, useState } from "react";
import "../../lib/client";
import { copiedAttachmentId } from "../../lib/copied-attachment-id";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { ErrorBannerProvider } from "../ui/ErrorBannerProvider";
import { ComposeForm } from "./ComposeForm";
import { type ComposeMode, ComposeProvider } from "./ComposeProvider";

const ORIGINAL = "The plans are in the files.";
const AUTOSAVE_MS = 2300;

const accounts = ["me@example.com", "club@example.com"].map((email, index) => ({
	accountId: `acc-${index + 1}`,
	email,
	smtpEnabled: true,
	smtpHost: "smtp.example.com",
	syncedServices: ["Mail"],
})) as unknown as RemitImapAccountResponse[];

const part = (partPath: string, type: string, filename?: string) => {
	const [mediaType, mediaSubtype] = type.split("/");
	return {
		partPath,
		mediaType,
		mediaSubtype,
		isMultipart: false,
		contentUrl: `/content/msg-1/${partPath}`,
		sizeOctets: 1200,
		...(filename && {
			disposition: "attachment",
			dispositionFilename: filename,
		}),
	};
};
const HTML = part("1", "TEXT/HTML");
const PLAN = part("2", "APPLICATION/PDF", "plan.pdf");
const FILM = part("3", "VIDEO/MP4", "film.mp4");
const MAP = part("4", "IMAGE/PNG", "map.png");

interface Draft {
	outboxMessageId: string;
	accountId: string;
	subject: string;
	textBody?: string;
	missingOriginalId?: string;
	attachments: RemitImapOutboxAttachmentResponse[];
	status: string;
}

let harness: DomHarness;
let http: HttpMock;
let parts: ReturnType<typeof part>[];
let content: string;
let drafts: Map<string, Draft>;
let sent: Draft[];
let made: number;
/** The copies that the server is making. */
let running: number;
/** What happens to a call instead of, or before, its answer. */
let onCall: (call: HttpCall) => unknown;
let show: (what: Partial<Shown>) => void;

const isNew = ({ method, path }: HttpCall) =>
	method === "POST" && path.endsWith("/outbox");
const isCopy = ({ path }: HttpCall) => path.endsWith("/from-message");
const asked = () =>
	http.calls.filter(isCopy).map(({ body }) => String(body?.partPath));
const isPart = (call: HttpCall, { partPath }: { partPath: string }) =>
	isCopy(call) && call.body?.partPath === partPath;
const lost = (): never => {
	throw new TypeError("Failed to fetch");
};
const tooLarge = (filename: string) =>
	Response.json(
		{
			code: "attachment_rejected",
			reason: "FileTooLarge",
			message: `"${filename}" is over the 25.0 MB a message can carry.`,
			limitBytes: 1,
			usedBytes: 0,
		},
		{ status: 413 },
	);
/** The calls that match wait until the function it gives is called. */
const waitsFor = (
	matches: (call: HttpCall) => boolean,
	then: () => unknown = () => undefined,
) => {
	let release = () => {};
	const held = new Promise<void>((resolve) => {
		release = resolve;
	});
	onCall = (call) => (matches(call) ? held.then(then) : undefined);
	return () => release();
};

const describeOriginal = (): RemitImapDescribeMessageResponse =>
	({
		message: { messageId: "msg-1" },
		envelope: {
			subject: "Plans",
			date: Date.UTC(2026, 5, 24, 9, 14),
			messageIdValue: "<m1@example.com>",
			from: [{ normalizedEmail: "dana@example.com", displayName: "Dana" }],
			replyTo: [],
			to: [{ normalizedEmail: "me@example.com" }],
			cc: [],
		},
		references: [],
		bodyParts: parts,
	}) as unknown as RemitImapDescribeMessageResponse;

/** As reader's server does it: the id of a copy, a whole keep list, a move. */
const answer = (call: HttpCall): unknown => {
	if (call.path.endsWith("/config")) return { accounts };
	if (call.path === "/content/msg-1/1")
		return new Response(content, { headers: { "content-type": "text/html" } });
	if (call.path.endsWith("/messages/msg-1")) return describeOriginal();
	if (call.method === "GET" && call.path.endsWith("/outbox"))
		return { items: structuredClone([...drafts.values()]) };
	if (isNew(call)) {
		made += 1;
		const id = `draft-${made}`;
		drafts.set(id, {
			attachments: [],
			status: "draft",
			...call.body,
			outboxMessageId: id,
		} as unknown as Draft);
		return structuredClone(drafts.get(id));
	}
	const [, id = ""] = /\/outbox\/([^/]+)/.exec(call.path) ?? [];
	const draft = drafts.get(id);
	if (!draft) return id ? httpError(404, `No draft ${id}`) : {};
	if (isCopy(call)) {
		const { messageId, partPath } = call.body as Record<string, string>;
		const copyId = copiedAttachmentId(id, messageId, partPath);
		const held = draft.attachments.find(
			({ outboxAttachmentId }) => outboxAttachmentId === copyId,
		);
		if (held) return held;
		const file = parts.find((candidate) => candidate.partPath === partPath);
		const copy = {
			outboxAttachmentId: copyId,
			outboxMessageId: id,
			filename: file?.dispositionFilename ?? "picture.png",
			contentType: "application/octet-stream",
			sizeBytes: 900,
			state: "Stored",
			contentId: `${copyId}@remit`,
			contentUrl: `/files/${copyId}`,
		} as RemitImapOutboxAttachmentResponse;
		draft.attachments.push(copy);
		return copy;
	}
	if (call.path.endsWith("/send")) {
		const goesWithout = call.url.includes("withoutOriginal=true");
		if (draft.missingOriginalId && !goesWithout)
			return httpError(400, "The original is missing.");
		draft.status = "queued";
		sent.push(structuredClone(draft));
	}
	if (call.method === "PATCH") {
		const { attachmentIds, missingOriginalId, ...fields } =
			call.body as Partial<Draft> & { attachmentIds?: string[] };
		const { accountId = draft.accountId } = fields;
		const isMove = accountId !== draft.accountId;
		if (isMove && running > 0)
			return httpError(409, "This draft changed while From was changed.");
		Object.assign(draft, JSON.parse(JSON.stringify(fields)), { accountId });
		if (missingOriginalId !== undefined)
			draft.missingOriginalId = missingOriginalId ?? undefined;
		if (attachmentIds)
			draft.attachments = draft.attachments.filter(({ outboxAttachmentId }) =>
				attachmentIds.includes(outboxAttachmentId),
			);
		if (isMove) {
			drafts.delete(id);
			draft.outboxMessageId = `${id}-moved`;
			drafts.set(draft.outboxMessageId, draft);
		}
	}
	return structuredClone(draft);
};

interface Shown {
	isOpen: boolean;
	mode: ComposeMode;
	id: string | undefined;
}

let shownId: string | undefined;
const Composer = () => {
	const [shown, setShown] = useState<Shown>({
		isOpen: true,
		mode: "forward",
		id: undefined,
	});
	show = (what) => act(() => setShown((before) => ({ ...before, ...what })));
	shownId = shown.id;
	if (!shown.isOpen) return null;
	const close = () => setShown((before) => ({ ...before, isOpen: false }));
	return createElement(ComposeForm, {
		mode: shown.mode,
		account: accounts[0],
		...(shown.mode === "forward" && {
			sourceMessage: original,
			sourceMessageId: "msg-1",
		}),
		outboxMessageId: shown.id,
		onDraftCreated: (id) => setShown((before) => ({ ...before, id })),
		onClose: close,
	});
};

let original: RemitImapDescribeMessageResponse;

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
Range.prototype.getBoundingClientRect = () =>
	document.body.getBoundingClientRect();

const mount = async (...files: ReturnType<typeof part>[]): Promise<void> => {
	parts = [HTML, ...files];
	original = describeOriginal();
	const root = createRootRoute();
	const mailbox = createRoute({
		getParentRoute: () => root,
		path: "/mail/$mailboxId",
	});
	http = mockFetch(async (call) => {
		if (isCopy(call)) running += 1;
		try {
			return (await onCall(call)) ?? answer(call);
		} finally {
			if (isCopy(call)) running -= 1;
		}
	});
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: root.addChildren([mailbox]),
				history: createMemoryHistory({ initialEntries: ["/mail/mbx-1"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ErrorBannerProvider,
				null,
				createElement(ComposeProvider, null, createElement(Composer)),
			),
		}),
	);
	await harness.waitFor(() => /Dana wrote/.test(harness.text()), "the quote");
};

const addressed = (): void => {
	const to = harness.query<HTMLInputElement>("#address-field-To");
	assert.ok(to);
	harness.type(to, "bob@example.com");
	harness.dispatch(
		to,
		new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
	);
};
const press = (label: string) => {
	const button = harness.byText("button", label);
	assert.ok(button, `there is no ${label}`);
	harness.click(button);
};
const takeOut = (filename: string) => {
	const button = harness.query(`[aria-label="Remove ${filename}"]`);
	assert.ok(button, `${filename} is not listed`);
	harness.click(button as HTMLElement);
};
const rows = () =>
	[...document.querySelectorAll("[data-testid=compose-attachment]")].map(
		(row) => [
			row.querySelector("bdi")?.textContent,
			row.getAttribute("data-state"),
		],
	);
const notice = () =>
	harness.query("[data-testid=compose-left-behind]")?.textContent ?? "";
/** Above the files, and why under each of them. */
const refused = () =>
	["compose-refused-files", "compose-attachment-error"].flatMap((id) =>
		[...document.querySelectorAll(`[data-testid=${id}]`)].map(
			(said) => said.textContent,
		),
	);
const goesOut = () => harness.waitFor(() => sent.length > 0, "the send", 5000);
const until = (what: () => boolean, name: string) =>
	harness.waitFor(what, name, 5000);
const filesOf = (draft: Draft | undefined) =>
	draft?.attachments.map(({ filename }) => filename);
/** The one mail that went out: whole, and these files each once. */
const assertSent = (...files: string[]) => {
	assert.equal(sent.length, 1);
	assert.deepEqual(filesOf(sent[0]), files);
	assert.equal(sent[0].missingOriginalId, undefined);
	assert.equal(String(sent[0].textBody).split(ORIGINAL).length - 1, 1);
};

beforeEach(() => {
	content = `<p>${ORIGINAL}</p>`;
	drafts = new Map();
	sent = [];
	made = 0;
	running = 0;
	onCall = () => undefined;
});
afterEach(() => {
	localStorage.clear();
	// The end of a test doesn't leave the message, which would keep its text.
	const { pathname } = window.location;
	const forward = "/mail/mbx-1/msg-1/forward";
	window.history.replaceState(
		null,
		"",
		shownId ? `${forward}/${shownId}` : forward,
	);
	harness.close();
	window.history.replaceState(null, "", pathname);
	http.restore();
});

describe("a forward that brings its files", () => {
	it("lists them at once and adds them when the draft is there", async () => {
		await mount(PLAN, FILM);
		assert.deepEqual(rows(), [
			["plan.pdf", "waiting"],
			["film.mp4", "waiting"],
		]);
		assert.deepEqual(asked(), []);

		addressed();
		await until(
			() => drafts.get("draft-1")?.textBody?.includes(ORIGINAL) === true,
			"the whole draft",
		);
		assert.deepEqual(asked(), ["2", "3"]);
		assert.equal(drafts.get("draft-1")?.missingOriginalId, undefined);
		press("Send");
		await goesOut();
		assertSent("plan.pdf", "film.mp4");
	});

	it("saves what is typed while a file is still coming, and says it isn't whole", async () => {
		await mount(PLAN);
		const arrive = waitsFor(isCopy);
		addressed();
		await until(() => asked().length === 1, "the first file");
		harness.type(
			harness.query("input[data-subject-field]") as HTMLInputElement,
			"The plans",
		);
		await until(
			() => drafts.get("draft-1")?.subject === "The plans",
			"the save",
		);
		assert.equal(drafts.get("draft-1")?.missingOriginalId, "msg-1");
		assert.doesNotMatch(
			String(drafts.get("draft-1")?.textBody),
			/The plans are/,
		);
		arrive();
		press("Send");
		await goesOut();
		assertSent("plan.pdf");
		assert.equal(sent[0].subject, "The plans");
	});

	it("goes out once on two presses while the files are coming", async () => {
		await mount(PLAN, FILM);
		const arrive = waitsFor(isCopy);
		addressed();
		press("Send");
		await until(() => asked().length === 1, "the first file");
		press("Send");
		arrive();
		await goesOut();
		await harness.wait(100);
		assertSent("plan.pdf", "film.mp4");
	});
});

describe("a file that can't come along", () => {
	it("is named with the reason, and Send waits until it is out", async () => {
		await mount(PLAN, FILM, MAP);
		onCall = (call) => (isPart(call, FILM) ? tooLarge("film.mp4") : undefined);
		addressed();
		press("Send");
		await until(() => refused().length > 0, "the refusal");
		await harness.wait(50);
		assert.deepEqual(refused(), [
			'"film.mp4" can\'t come alongGo on without it',
			'"film.mp4" is over the 25.0 MB a message can carry.',
		]);
		assert.match(harness.text(), /Couldn't send message/);
		assert.deepEqual(rows(), [
			["plan.pdf", "attached"],
			["film.mp4", "failed"],
			["map.png", "attached"],
		]);
		press("Send");
		await harness.wait(100);
		assert.equal(sent.length, 0);
		assert.match(harness.text(), /can't come along\. Remove it before sending/);
		assert.equal(document.activeElement?.textContent, "Go on without it");

		press("Go on without it");
		assert.deepEqual(refused(), []);
		press("Send");
		await goesOut();
		assert.doesNotMatch(harness.text(), /Can't send yet|Couldn't send/);
		assertSent("plan.pdf", "map.png");
	});

	it("keeps Send blocked when the server doesn't find it", async () => {
		await mount(PLAN, FILM);
		onCall = (call) =>
			isPart(call, FILM) ? httpError(404, "Not found") : undefined;
		addressed();
		press("Send");
		await until(() => refused().length > 0, "the refusal");
		assert.deepEqual(refused(), [
			'"film.mp4" can\'t come alongGo on without it',
			'Remit can\'t read "film.mp4" in the original message.',
		]);
		press("Send");
		await harness.wait(100);
		assert.equal(sent.length, 0);

		press("Go on without it");
		press("Send");
		await goesOut();
		assertSent("plan.pdf");
	});

	it("is said about a picture that is written into the text", async () => {
		content = `<p>${ORIGINAL}</p><img src="data:image/png;base64,iVBORw0KGgo=">`;
		await mount(PLAN);
		assert.match(notice(), /^Not included: a picture in the message/);
		addressed();
		press("Send");
		await goesOut();
		assertSent("plan.pdf");
	});
});

describe("a file that the person takes out", () => {
	it("stays out, before there is a draft", async () => {
		await mount(PLAN, FILM);
		takeOut("film.mp4");
		addressed();
		press("Send");
		await goesOut();
		assertSent("plan.pdf");
		assert.deepEqual(asked(), ["2"]);
	});

	it("stays out while it is being added, and the next one still comes", async () => {
		await mount(PLAN, FILM);
		const arrive = waitsFor((call) => isPart(call, PLAN));
		addressed();
		await until(() => asked().length === 1, "the first file");
		takeOut("plan.pdf");
		arrive();
		press("Send");
		await goesOut();
		assertSent("film.mp4");
	});

	it("stays out when its answer got lost and the server has it", async () => {
		await mount(PLAN, FILM);
		onCall = (call) => {
			if (!isPart(call, PLAN)) return undefined;
			answer(call);
			return lost();
		};
		addressed();
		await until(() => rows()[0][1] === "failed", "the lost answer");
		assert.deepEqual(filesOf(drafts.get("draft-1")), ["plan.pdf"]);
		takeOut("plan.pdf");
		press("Send");
		await goesOut();
		assertSent("film.mp4");
	});

	it("stays out when the draft is closed before all files are in", async () => {
		await mount(PLAN, FILM, MAP);
		takeOut("map.png");
		onCall = (call) => (isPart(call, FILM) ? tooLarge("film.mp4") : undefined);
		addressed();
		await until(() => refused().length > 0, "the refusal");
		takeOut("plan.pdf");
		await until(
			() => filesOf(drafts.get("draft-1"))?.length === 0,
			"the removal",
		);
		show({ isOpen: false });
		show({ isOpen: true, mode: "new", id: "draft-1" });
		await until(() => refused().length > 0, "the refusal, once more");
		assert.deepEqual(rows(), [["film.mp4", "failed"]]);
		press("Go on without it");
		press("Send");
		await goesOut();
		assertSent();
	});

	it("stays out when it was still being added as the draft was closed", async () => {
		await mount(PLAN, FILM);
		const arrive = waitsFor(
			(call) => isPart(call, PLAN) && asked().length === 1,
		);
		addressed();
		await until(() => asked().length === 1, "the first file");
		show({ isOpen: false });
		show({ isOpen: true, mode: "new", id: "draft-1" });
		await until(
			() => rows().length === 2 && rows()[0][1] === "attached",
			"the file, added again",
		);
		takeOut("plan.pdf");
		await until(
			() => !filesOf(drafts.get("draft-1"))?.includes("plan.pdf"),
			"the removal",
		);
		arrive();
		await until(
			() => filesOf(drafts.get("draft-1"))?.includes("plan.pdf") === true,
			"the late copy",
		);
		press("Send");
		await goesOut();
		assertSent("film.mp4");
	});
});

const subject = () =>
	harness.query("input[data-subject-field]") as HTMLInputElement;
const isSend = ({ path }: HttpCall) => path.endsWith("/send");

describe("a file that was taken out of a forward that isn't in Drafts yet", () => {
	const openAgain = () => {
		show({ isOpen: false });
		show({ isOpen: true, mode: "forward", id: undefined });
	};
	const onlyPlan = async () => {
		await until(() => rows().length > 0, "the files");
		await harness.wait(100);
		assert.deepEqual(rows(), [["plan.pdf", "waiting"]]);
		addressed();
		press("Send");
		await goesOut();
		assertSent("plan.pdf");
	};

	const isRefused = async () => {
		onCall = (call) => (isNew(call) ? httpError(400, "Not now.") : undefined);
		await until(
			() => /Couldn't save draft/.test(harness.text()),
			"the refusal",
		);
		onCall = () => undefined;
	};

	it("stays out when nothing was typed", async () => {
		await mount(PLAN, FILM);
		takeOut("film.mp4");
		await isRefused();
		openAgain();
		await onlyPlan();
	});

	it("stays out when it was taken out after the text", async () => {
		await mount(PLAN, FILM);
		harness.type(subject(), "The plans");
		takeOut("film.mp4");
		await isRefused();
		openAgain();
		await until(() => subject().value === "The plans", "the text");
		await onlyPlan();
	});

	it("stays out of the draft that is made without a To address", async () => {
		await mount(PLAN, FILM);
		takeOut("film.mp4");
		show({ isOpen: false });
		await until(() => drafts.size === 1, "the draft");
		await harness.wait(50);
		show({ isOpen: true, mode: "new", id: "draft-1" });
		await until(() => rows()[0]?.[1] === "attached", "the files");
		addressed();
		press("Send");
		await goesOut();
		assertSent("plan.pdf");
		assert.equal(drafts.size, 1);
	});

	it("stays out when the forward is closed before its first save is answered", async () => {
		await mount(PLAN, FILM);
		takeOut("film.mp4");
		const arrive = waitsFor(isNew);
		addressed();
		await until(() => http.calls.some(isNew), "the first save");
		show({ isOpen: false });
		arrive();
		await until(() => drafts.size === 1, "the draft");
		await harness.wait(50);
		show({ isOpen: true, mode: "new", id: "draft-1" });
		await until(() => rows()[0]?.[1] === "attached", "the files");
		press("Send");
		await goesOut();
		assertSent("plan.pdf");
	});
});

describe("a forward that is closed while its first file is added, and opened again", () => {
	const closedAndOpened = async () => {
		await mount(PLAN, FILM);
		const arrive = waitsFor(isCopy);
		addressed();
		await until(() => asked().length === 1, "the first file");
		return () => {
			show({ isOpen: false });
			show({ isOpen: true, mode: "new", id: "draft-1" });
			return arrive;
		};
	};
	const listed = () => until(() => rows().length === 2, "the files");
	/** What the closed composer still does has an answer by then. */
	const allAnswered = () => harness.wait(100);

	it("leaves out the file that is taken out while it waits", async () => {
		const openAgain = await closedAndOpened();
		const arrive = openAgain();
		await listed();
		takeOut("film.mp4");
		arrive();
		await allAnswered();
		press("Send");
		await goesOut();
		assertSent("plan.pdf");
		assert.ok(!asked().includes("3"));
	});

	it("leaves out the file that was on its way", async () => {
		const openAgain = await closedAndOpened();
		const arrive = openAgain();
		// The new composer has its answer before the closed one.
		onCall = () => undefined;
		await until(() => rows()[1]?.[1] === "attached", "the files");
		takeOut("plan.pdf");
		press("Send");
		await allAnswered();
		arrive();
		await goesOut();
		assertSent("film.mp4");
	});

	it("leaves out a file that is taken out while its Send runs", async () => {
		const openAgain = await closedAndOpened();
		press("Send");
		const arrive = openAgain();
		await listed();
		takeOut("film.mp4");
		arrive();
		await goesOut();
		await allAnswered();
		assertSent("plan.pdf");
	});
});

describe("a connection that is lost halfway", () => {
	const losesFilm = () => {
		onCall = (call) => {
			if (!isPart(call, FILM)) return undefined;
			answer(call);
			return lost();
		};
	};

	it("stops there, and Send goes on with it", async () => {
		await mount(PLAN, FILM, MAP);
		losesFilm();
		addressed();
		press("Send");
		await until(() => rows()[1][1] === "failed", "the lost answer");
		await harness.wait(100);
		assert.equal(sent.length, 0);
		assert.equal(notice(), "", "nothing is wrong with the file");
		assert.match(harness.text(), /Remit didn't answer\. Press Send again\./);
		assert.ok(!asked().includes("4"));

		onCall = () => undefined;
		press("Send");
		await goesOut();
		assertSent("plan.pdf", "film.mp4", "map.png");
		assert.doesNotMatch(harness.text(), /Couldn't send message/);
	});

	it("is completed from Drafts, with each file once", async () => {
		await mount(PLAN, FILM, MAP);
		losesFilm();
		addressed();
		await until(() => rows()[1][1] === "failed", "the lost answer");
		show({ isOpen: false });
		onCall = () => undefined;
		show({ isOpen: true, mode: "new", id: "draft-1" });
		await until(
			() =>
				rows().length === 3 &&
				rows().every(([, state]) => state === "attached"),
			"the files",
		);
		press("Send");
		await goesOut();
		assertSent("plan.pdf", "film.mp4", "map.png");
		assert.deepEqual(asked(), ["2", "3", "4"]);
	});

	it("is said about a Send whose composer was closed", async () => {
		await mount(PLAN);
		const drop = waitsFor(isCopy, lost);
		addressed();
		press("Send");
		await until(() => asked().length === 1, "the first file");
		show({ isOpen: false });
		drop();
		await until(
			() => /"Fwd: Plans" wasn't sent\./.test(harness.text()),
			"what happened to it",
		);
		assert.match(harness.text(), /Open it again from Drafts/);
		assert.equal(sent.length, 0);
	});

	for (const [moment, isHeld] of [
		["before its first save is answered", isNew],
		["while its first file is added", isCopy],
	] as const) {
		it(`sends the whole message when the composer was closed ${moment}`, async () => {
			await mount(PLAN, FILM);
			const arrive = waitsFor(isHeld);
			addressed();
			press("Send");
			await until(() => http.calls.some(isHeld), "the call");
			show({ isOpen: false });
			arrive();
			await goesOut();
			assertSent("plan.pdf", "film.mp4");
		});
	}
	for (const [moment, isMoment] of [
		["its files are added", isCopy],
		["the mail goes out", ({ path }: HttpCall) => path.endsWith("/send")],
	] as const)
		it(`brings the files along again with what was typed while ${moment}`, async () => {
			await mount(PLAN, FILM);
			takeOut("film.mp4");
			const arrive = waitsFor((call) => isMoment(call) && sent.length === 0);
			addressed();
			press("Send");
			await until(() => http.calls.some(isMoment), moment);
			const subject = () =>
				harness.query<HTMLInputElement>("[placeholder=Subject]");
			harness.type(subject() as HTMLInputElement, "Plans, corrected");
			show({ isOpen: false });
			arrive();
			await until(() => /went out without them/.test(harness.text()), "it");
			assertSent("plan.pdf");
			show({ isOpen: true, mode: "new", id: "draft-2" });
			await until(() => subject()?.value === "Plans, corrected", "the text");
			await until(() => rows().length === 1, "its file");
			press("Send");
			await until(() => sent.length === 2, "the second mail");
			assert.deepEqual(filesOf(sent[1]), ["plan.pdf"]);
			assert.equal(String(sent[1].textBody).split(ORIGINAL).length - 1, 1);
		});

	it("has the text again that was typed while its files were added, when that Send fails", async () => {
		await mount(PLAN, FILM);
		const from = harness.query("#from-account-selector");
		assert.ok(from);
		harness.select(from, "club@example.com");
		const arrive = waitsFor(isCopy);
		addressed();
		press("Send");
		await until(() => asked().length === 1, "the first file");
		harness.type(subject(), "The new plans");
		show({ isOpen: false });
		onCall = (call) => (isSend(call) ? httpError(400, "Refused.") : undefined);
		arrive();
		await until(() => /Refused\./.test(harness.text()), "the refusal");

		onCall = () => undefined;
		show({ isOpen: true, mode: "new", id: [...drafts.keys()][0] });
		await until(() => rows().length === 2, "the files");
		assert.equal(subject().value, "The new plans");
		press("Send");
		await goesOut();
		assertSent("plan.pdf", "film.mp4");
		assert.equal(sent[0].subject, "The new plans");
	});

	it("has the text again that was typed after Send, when no save of it arrives", async () => {
		await mount(PLAN);
		const drop = waitsFor(isNew, lost);
		addressed();
		await until(() => http.calls.some(isNew), "the first save");
		press("Send");
		harness.type(subject(), "The new plans");
		show({ isOpen: false });
		drop();
		await until(() => /wasn't sent/.test(harness.text()), "the notice");

		onCall = () => undefined;
		show({ isOpen: true, mode: "forward", id: undefined });
		await until(() => subject().value === "The new plans", "the text");
		press("Send");
		await goesOut();
		assertSent("plan.pdf");
		assert.equal(sent[0].subject, "The new plans");
	});

	it("has the text again that was typed after Send, when a file isn't added", async () => {
		await mount(PLAN);
		const drop = waitsFor(isNew, lost);
		addressed();
		await until(() => http.calls.some(isNew), "the first save");
		press("Send");
		harness.type(subject(), "The new plans");
		show({ isOpen: false });
		onCall = (call) => (isCopy(call) ? lost() : undefined);
		drop();
		await until(() => /wasn't sent/.test(harness.text()), "the notice");

		onCall = () => undefined;
		show({ isOpen: true, mode: "new", id: "draft-1" });
		await until(() => subject().value === "The new plans", "the text");
	});
});

it("isn't sent over newer text that was chosen while its files were added", async () => {
	await mount(PLAN);
	let addFile = () => {};
	const added = new Promise<void>((resolve) => {
		addFile = resolve;
	});
	let read = () => {};
	const isReadAgain = new Promise<void>((resolve) => {
		read = resolve;
	});
	const isRead = ({ method, path }: HttpCall) =>
		method === "GET" && /\/outbox\/[^/]+$/.test(path);
	onCall = (call) => {
		if (isCopy(call)) return added.then(() => undefined);
		if (isRead(call)) return isReadAgain.then(() => undefined);
	};
	addressed();
	await until(() => asked().length === 1, "the file");
	harness.type(subject(), "Typed here");
	await until(() => http.calls.some(isRead), "the save");
	const draft = drafts.get("draft-1");
	assert.ok(draft);
	draft.subject = "Typed on the phone";
	press("Send");
	read();
	await until(() => /changed somewhere else/.test(harness.text()), "the alert");
	press("Show other text");
	press("Use this text");
	addFile();
	await harness.wait(AUTOSAVE_MS);

	assert.equal(sent.length, 0);
	assert.equal(draft.subject, "Typed on the phone");
	assert.equal(subject().value, "Typed on the phone");
	press("Show other text");
	assert.match(harness.text(), /Subject: Typed here/);
});

describe("a finished forward that is opened from Drafts", () => {
	const saysSo = () => /only go along if they are/.test(harness.text());

	for (const [files, isSaid] of [
		[[], true],
		[["plan.pdf"], false],
	] as const)
		it(`${isSaid ? "says" : "doesn't say"} that files have to be attached here with ${files.length} files on it`, async () => {
			await mount(PLAN);
			drafts.set("draft-9", {
				outboxMessageId: "draft-9",
				accountId: "acc-1",
				subject: "Fwd: Plans",
				textBody: `See this.\n\n---------- Forwarded message ----------\nFrom: Dana`,
				toAddresses: ["bob@example.com"],
				attachments: files.map((filename) => ({
					outboxAttachmentId: filename,
					filename,
					state: "Stored",
				})),
				status: "draft",
			} as unknown as Draft);
			show({ mode: "new", id: "draft-9" });
			await until(() => subject().value === "Fwd: Plans", "the draft");
			assert.equal(saysSo(), isSaid);
			harness.type(subject(), "Plans, corrected");
			await until(
				() => drafts.get("draft-9")?.subject === "Plans, corrected",
				"the save",
			);
			await harness.wait(50);
			assert.equal(saysSo(), isSaid);
		});
});

describe("another account in From", () => {
	it("says that the draft is gone when another tab moved it", async () => {
		await mount(PLAN, FILM);
		onCall = (call) => {
			const draft = drafts.get("draft-1");
			if (!isPart(call, FILM) || !draft) return undefined;
			drafts.delete("draft-1");
			drafts.set("draft-1-moved", { ...draft, accountId: "acc-2" });
			return undefined;
		};
		addressed();
		press("Send");
		await until(
			() => harness.query("[data-testid=compose-draft-gone]") !== null,
			"what happened to it",
		);
		assert.deepEqual(refused(), []);
		assert.match(
			harness.text(),
			/Look in the Outbox and Sent before you send it\. Its files come along/,
		);
		assert.match(harness.text(), /Save failed/);
		assert.equal(sent.length, 0);
	});

	for (const moment of ["before", "after"])
		it(`says that the draft is gone when a file was taken out ${moment} that`, async () => {
			await mount(PLAN, FILM);
			addressed();
			await until(
				() => drafts.get("draft-1")?.textBody?.includes(ORIGINAL) === true,
				"the whole draft",
			);
			if (moment === "before") {
				takeOut("film.mp4");
				await until(
					() => filesOf(drafts.get("draft-1"))?.length === 1,
					"the removal",
				);
				await harness.wait(AUTOSAVE_MS);
			}
			drafts.clear();
			if (moment === "after") takeOut("film.mp4");
			else press("Send");
			await until(
				() => harness.query("[data-testid=compose-draft-gone]") !== null,
				"what happened to it",
			);
			assert.deepEqual(refused(), []);
			assert.deepEqual(rows(), [["plan.pdf", "attached"]]);
			assert.match(harness.text(), /Save failed/);
			assert.doesNotMatch(
				harness.text(),
				/Press Send again|could not be removed/,
			);
			assert.equal(sent.length, 0);
		});

	it("is whole again in the new draft when its draft was gone", async () => {
		await mount(PLAN, FILM);
		addressed();
		await until(
			() => drafts.get("draft-1")?.textBody?.includes(ORIGINAL) === true,
			"the whole draft",
		);
		drafts.clear();
		const subject = () =>
			harness.query<HTMLInputElement>("input[data-subject-field]");
		harness.type(subject() as HTMLInputElement, "Look at this");
		await until(
			() => harness.query("[data-testid=compose-draft-gone]") !== null,
			"what happened to it",
		);
		show({ isOpen: false });
		await until(() => drafts.has("draft-2"), "the new draft");

		show({ isOpen: true, mode: "new", id: "draft-2" });
		await until(() => subject()?.value === "Look at this", "its text");
		await until(
			() => drafts.size === 1 && rows().every(([, is]) => is === "attached"),
			"the files",
		);
		press("Send");
		await goesOut();
		assertSent("plan.pdf", "film.mp4");
		assert.equal(sent[0].subject, "Look at this");
	});

	it("waits for a file that is taken out while it is added", async () => {
		await mount(PLAN);
		const arrive = waitsFor(isCopy);
		addressed();
		await until(() => asked().length === 1, "the file");
		takeOut("plan.pdf");
		const from = harness.query("#from-account-selector");
		assert.ok(from);
		harness.select(from, "club@example.com");
		await harness.wait(AUTOSAVE_MS);
		arrive();
		press("Send");
		await goesOut();
		assertSent();
		assert.equal(sent[0].accountId, "acc-2");
		assert.doesNotMatch(harness.text(), /Couldn't/);
	});

	it("is used once the files are in, and no file comes twice", async () => {
		await mount(PLAN, FILM);
		const arrive = waitsFor((call) => isPart(call, FILM));
		addressed();
		await until(() => asked().length === 2, "the second file");
		const from = harness.query("#from-account-selector");
		assert.ok(from);
		harness.select(from, "club@example.com");
		await harness.wait(AUTOSAVE_MS);
		assert.deepEqual([...drafts.keys()], ["draft-1"]);
		arrive();
		press("Send");
		await goesOut();
		assertSent("plan.pdf", "film.mp4");
		assert.equal(sent[0].accountId, "acc-2");
		assert.deepEqual(asked(), ["2", "3"]);
	});

	it("waits for an original that isn't there yet, and no file comes twice", async () => {
		await mount(PLAN, FILM);
		onCall = (call) => (isPart(call, FILM) ? lost() : undefined);
		addressed();
		await until(() => rows()[1][1] === "failed", "the lost connection");
		show({ isOpen: false });
		const load = waitsFor(({ path }) => path.endsWith("/messages/msg-1"));
		show({ isOpen: true, mode: "new", id: "draft-1" });
		await until(() => rows().length === 1, "the file it has");
		const from = harness.query("#from-account-selector");
		assert.ok(from);
		harness.select(from, "club@example.com");
		await harness.wait(AUTOSAVE_MS);
		load();
		await until(
			() =>
				rows().length === 2 &&
				rows().every(([, state]) => state === "attached"),
			"the files",
		);
		press("Send");
		await goesOut();
		assertSent("plan.pdf", "film.mp4");
		assert.equal(sent[0].accountId, "acc-2");
	});
});

describe("what the device remembers about the files that were taken out", () => {
	const remembered = () =>
		Object.keys(localStorage).filter((key) => /taken-out/.test(key));

	for (const [end, finish] of [
		["sent", () => press("Send")],
		["thrown away", () => harness.click(harness.byLabel("Discard"))],
	] as const)
		it(`is gone once the mail is ${end} from another account`, async () => {
			await mount(PLAN, FILM);
			takeOut("film.mp4");
			addressed();
			await until(() => rows()[0]?.[1] === "attached", "the file");
			assert.deepEqual(remembered(), ["remit:taken-out:draft-1"]);
			const from = harness.query("#from-account-selector");
			assert.ok(from);
			harness.select(from, "club@example.com");
			await until(() => drafts.has("draft-1-moved"), "the move");
			await harness.wait(50);
			assert.deepEqual(remembered(), ["remit:taken-out:draft-1-moved"]);
			finish();
			await until(() => remembered().length === 0, "nothing left");
		});
});
