/**
 * A save looked up the open draft when its turn came. Whoever pressed Send on a
 * slow connection and opened another draft had the first text written over the
 * second one, and the second one was sent.
 *
 * The stub keeps every draft by its id, and holds back what a test tells it to.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { BroadcastChannel } from "node:worker_threads";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { indexedDB } from "fake-indexeddb";
import { act, createElement, useState } from "react";
import { installSession } from "../../lib/session";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { assertReportsHoldNoMail } from "../../test-support/public-report";
import { ErrorBannerProvider } from "../ui/ErrorBannerProvider";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";
import "../../lib/client";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
Object.defineProperty(globalThis, "sessionStorage", {
	configurable: true,
	value: window.sessionStorage,
});
Object.assign(globalThis, { indexedDB });
const originalChannel = globalThis.BroadcastChannel;
globalThis.BroadcastChannel = class extends BroadcastChannel {
	constructor(name: string) {
		super(name);
		this.unref();
	}
} as unknown as typeof globalThis.BroadcastChannel;
installSession({
	getToken: async () => null,
	signOut: () => {},
	signInUrl: "/",
	stop: () => {},
	sessionUrl: "/api/session",
});
globalThis.BroadcastChannel = originalChannel;

const AUTOSAVE_MS = 2200;
const accounts = ["first", "second"].map((name) => ({
	accountId: `acc-${name}`,
	email: `${name}@example.com`,
	smtpEnabled: true,
})) as unknown as RemitImapAccountResponse[];
const [first, second] = accounts;
assert.ok(first && second);

const file = (outboxAttachmentId: string, filename: string) => ({
	outboxAttachmentId,
	filename,
	contentId: `${outboxAttachmentId}@remit`,
	contentType: "text/csv",
	contentUrl: `https://content.test/${outboxAttachmentId}`,
	sizeBytes: 5,
	state: "Stored",
});
const savedDraft = (outboxMessageId: string, subject: string) => ({
	outboxMessageId,
	accountId: first.accountId,
	fromAddress: first.email,
	toAddresses: ["friend@example.com"],
	ccAddresses: [] as string[],
	bccAddresses: [] as string[],
	subject,
	textBody: `Body of ${subject}`,
	htmlBody: "",
	references: [],
	attachments: [file(`${outboxMessageId}-file`, `${subject}.csv`)],
	status: "draft",
});
type Stored = ReturnType<typeof savedDraft>;

let harness: DomHarness;
let http: HttpMock;
let stored: Map<string, Stored>;
let sent: string[];
let openId: string | undefined;
let closed: number;
let open: (id: string | undefined) => void;
let close: (isClosed: boolean) => void;
let hold: ((call: HttpCall) => Promise<unknown> | undefined) | undefined;
const closeRequestRef: {
	current: (() => Promise<boolean | undefined>) | null;
} = { current: null };

const answer = async (call: HttpCall): Promise<unknown> => {
	if (call.path === "/api/session") return { partitionKey: "P" };
	if (call.path.endsWith("/config")) return { accounts };
	const refused = await hold?.(call);
	if (refused) return refused;
	if (call.method === "GET" && call.path.endsWith("/outbox"))
		return { items: [...stored.values()] };
	if (call.method === "POST" && call.path.endsWith("/outbox")) {
		const created = {
			...savedDraft(`draft-new-${stored.size}`, ""),
			...call.body,
			attachments: [],
		};
		stored.set(created.outboxMessageId, created);
		return created;
	}
	const [, id = ""] = /\/(draft-[^/]+)/.exec(call.path) ?? [];
	const draft = stored.get(id);
	if (!draft) return httpError(404, `OutboxMessage not found: ${id}`);
	if (call.path.endsWith("/send")) sent.push(id);
	if (call.method === "DELETE") stored.delete(id);
	if (call.method !== "PATCH") return draft;
	const { attachmentIds, accountId, ...edit } = call.body ?? {};
	Object.assign(draft, edit);
	if (attachmentIds)
		draft.attachments = draft.attachments.filter((kept) =>
			(attachmentIds as string[]).includes(kept.outboxAttachmentId),
		);
	if (!accountId || accountId === draft.accountId) return draft;
	stored.delete(id);
	const moved = {
		...draft,
		accountId: accountId as string,
		outboxMessageId: `${id}-moved`,
	};
	stored.set(moved.outboxMessageId, moved);
	return moved;
};

const Composer = ({ start }: { start: string | undefined }) => {
	const [id, setId] = useState(start);
	const [isClosed, setIsClosed] = useState(false);
	openId = id;
	open = (next) => act(() => setId(next));
	close = (next) => act(() => setIsClosed(next));
	if (isClosed) return null;
	return createElement(ComposeForm, {
		mode: "new",
		account: first,
		outboxMessageId: id,
		onDraftCreated: setId,
		onClose: () => {
			closed += 1;
		},
		closeRequestRef,
	});
};

const mount = async (start: string | undefined): Promise<void> => {
	http = mockFetch(answer);
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ErrorBannerProvider,
				null,
				createElement(
					ComposeProvider,
					null,
					createElement(Composer, { start }),
				),
			),
		}),
	);
	if (start) await harness.waitFor(() => subject().value !== "", "the draft");
	await harness.wait(50);
};

beforeEach(() => {
	stored = new Map(
		["one", "two"].map((name) => [
			`draft-${name}`,
			savedDraft(`draft-${name}`, name),
		]),
	);
	sent = [];
	closed = 0;
	hold = undefined;
});
afterEach(() => {
	assertReportsHoldNoMail();
	harness.close();
	http.restore();
	window.sessionStorage.clear();
});

const subject = (): HTMLInputElement => {
	const field = harness.query<HTMLInputElement>("input[data-subject-field]");
	assert.ok(field);
	return field;
};
const isWrite = ({ method, path }: HttpCall) =>
	method === "PATCH" || (method === "POST" && path.endsWith("/outbox"));
const writes = () => http.calls.filter(isWrite);
const press = (label: string) => harness.click(harness.byText("button", label));
const openTwo = async () => {
	open("draft-two");
	await harness.waitFor(() => subject().value === "two", "the second draft");
};
/** Holds the first write until the returned function is called. */
const holdFirstWrite = (result?: Response) => {
	let release = () => {};
	const held = new Promise<unknown>((resolve) => {
		release = () => resolve(result);
	});
	let isFirst = true;
	hold = (call) => {
		if (!isFirst || !isWrite(call)) return;
		isFirst = false;
		return held;
	};
	return async () => {
		release();
		await harness.wait(300);
	};
};
const addTo = (label: "To" | "Cc", email: string) => {
	const field = harness.query<HTMLInputElement>(`#address-field-${label}`);
	assert.ok(field);
	harness.type(field, email);
	harness.dispatch(
		field,
		new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
	);
};
const newMessage = (text: string) => {
	addTo("To", "friend@example.com");
	harness.type(subject(), text);
};
const subjects = () =>
	[...stored.values()].map((draft) => draft.subject).sort();
const assertTwoIsUntouched = () => {
	assert.deepEqual(stored.get("draft-two"), savedDraft("draft-two", "two"));
	assert.equal(openId, "draft-two");
	assert.equal(subject().value, "two");
	assert.equal(closed, 0);
	assert.doesNotMatch(harness.text(), /Couldn't/);
};

describe("a draft that is left for another one while it is saved", () => {
	it("is sent itself after a slow autosave", async () => {
		await mount("draft-one");
		const release = holdFirstWrite();
		harness.type(subject(), "Typed first");
		await harness.waitFor(() => writes().length === 1, "the autosave", 4000);
		harness.type(subject(), "Typed last");
		press("Send");
		await openTwo();
		await release();

		assert.deepEqual(sent, ["draft-one"]);
		assert.equal(stored.get("draft-one")?.subject, "Typed last");
		assertTwoIsUntouched();
	});

	it("is sent itself after a slow Send, and the other one is saved and sent meanwhile", async () => {
		await mount("draft-one");
		let release = () => {};
		const held = new Promise<undefined>((resolve) => {
			release = () => resolve(undefined);
		});
		hold = (call) => (call.path.endsWith("draft-one/send") ? held : undefined);
		press("Send");
		await openTwo();
		harness.type(subject(), "Typed in two");
		await harness.wait(AUTOSAVE_MS);
		assert.equal(stored.get("draft-two")?.subject, "Typed in two");
		press("Send");
		await harness.waitFor(() => sent.length === 1, "the second is sent");
		release();
		await harness.wait(300);

		assert.deepEqual(sent, ["draft-two", "draft-one"]);
		assert.equal(stored.get("draft-one")?.subject, "one");
		assert.equal(closed, 1);
	});

	it("is saved when the save had not started yet", async () => {
		await mount("draft-one");
		harness.type(subject(), "Typed and left");
		await openTwo();
		await harness.wait(AUTOSAVE_MS);

		assert.equal(stored.get("draft-one")?.subject, "Typed and left");
		assertTwoIsUntouched();
	});

	it("moves to the account chosen for it, also when the other one is on that account", async () => {
		stored.set("draft-two", {
			...savedDraft("draft-two", "two"),
			accountId: second.accountId,
		});
		await mount("draft-one");
		const release = holdFirstWrite();
		harness.type(subject(), "Typed first");
		await harness.waitFor(() => writes().length === 1, "the autosave", 4000);
		const from = harness.query("#from-account-selector");
		assert.ok(from);
		harness.select(from, second.email);
		press("Send");
		await openTwo();
		await release();

		assert.deepEqual(sent, ["draft-one-moved"]);
		assert.equal(openId, "draft-two");
	});

	it("loses the file that was removed from it, and the other one keeps its own", async () => {
		await mount("draft-one");
		const release = holdFirstWrite();
		harness.type(subject(), "Typed first");
		await harness.waitFor(() => writes().length === 1, "the autosave", 4000);
		harness.click(harness.byLabel("Remove one.csv"));
		await openTwo();
		await release();

		assert.deepEqual(stored.get("draft-one")?.attachments, []);
		assertTwoIsUntouched();
	});

	it("says so when it was gone by the time it was sent", async () => {
		await mount("draft-one");
		const release = holdFirstWrite();
		press("Send");
		await openTwo();
		stored.delete("draft-one");
		await release();

		assert.deepEqual(sent, []);
		assert.match(
			harness.text(),
			/"one" was moved, sent or deleted somewhere else/,
		);
		assert.doesNotMatch(harness.text(), /nothing was sent/);
		assert.doesNotMatch(harness.text(), /not found/);
		assert.equal(subject().value, "two");
	});

	for (const [step, path, says] of [
		["save", "draft-one", /Couldn't send message"one" wasn't sent\./],
		[
			"send",
			"draft-one/send",
			/Couldn't send message"one" may not have been sent\./,
		],
	] as const) {
		it(`says which mail was not sent when its ${step} failed`, async () => {
			await mount("draft-one");
			let fail = () => {};
			const failing = new Promise<Response>((resolve) => {
				fail = () => resolve(httpError(500));
			});
			hold = (call) =>
				call.method !== "GET" && call.path.endsWith(`/${path}`)
					? failing
					: undefined;
			press("Send");
			await openTwo();
			fail();
			await harness.wait(300);

			assert.deepEqual(sent, []);
			assert.match(harness.text(), says);
		});
	}

	it("does not close the other one when closing had to wait for its save", async () => {
		await mount("draft-one");
		const release = holdFirstWrite();
		harness.type(subject(), "Typed first");
		const closing = closeRequestRef.current?.();
		await openTwo();
		await release();

		assert.equal(await closing, undefined);
		assert.equal(stored.get("draft-one")?.subject, "Typed first");
		assertTwoIsUntouched();
	});

	it("says that it was not saved when closing had to wait for that", async () => {
		await mount("draft-one");
		const release = holdFirstWrite(httpError(500));
		harness.type(subject(), "Typed first");
		void closeRequestRef.current?.();
		await openTwo();
		assert.doesNotMatch(harness.text(), /Couldn't/);
		await release();

		assert.match(harness.text(), /Couldn't save draft/);
	});

	for (const [status, title, says] of [
		[500, /Couldn't save draft/, /"Typed and left" may not have been saved\./],
		[
			404,
			/Your text isn't saved yet/,
			/"Typed and left" was moved, sent or deleted somewhere else/,
		],
	] as const) {
		it(`says which draft was not saved after a ${status}`, async () => {
			await mount("draft-one");
			hold = (call) =>
				isWrite(call) ? Promise.resolve(httpError(status)) : undefined;
			harness.type(subject(), "Typed and left");
			await openTwo();
			await harness.wait(AUTOSAVE_MS);

			assert.match(harness.text(), title);
			assert.match(harness.text(), says);
		});
	}

	for (const [message, start] of [
		["saved", "draft-one"],
		["new", undefined],
	] as const)
		it(`takes the notice about a ${message} message away once it is saved`, async () => {
			await mount(start);
			hold = (call) =>
				isWrite(call) ? Promise.resolve(httpError(500)) : undefined;
			newMessage("Typed first");
			await harness.wait(AUTOSAVE_MS);
			assert.match(harness.text(), /Couldn't save draft/);
			hold = undefined;
			harness.type(subject(), "Typed last");
			await openTwo();
			assert.match(harness.text(), /Couldn't save draft/);
			await harness.wait(AUTOSAVE_MS);

			assert.ok(subjects().includes("Typed last"));
			assertTwoIsUntouched();
		});

	it("does not hold back the other one while its save is slow", async () => {
		await mount("draft-one");
		const release = holdFirstWrite();
		harness.type(subject(), "Typed first");
		await harness.waitFor(() => writes().length === 1, "the autosave", 4000);
		await openTwo();
		press("Send");
		await harness.waitFor(() => sent.length === 1, "the second is sent");
		assert.deepEqual(sent, ["draft-two"]);
		await release();
		assert.equal(stored.get("draft-one")?.subject, "Typed first");
	});

	it("shows its files again when it is opened again", async () => {
		await mount("draft-one");
		open(undefined);
		await harness.wait(50);
		assert.doesNotMatch(harness.text(), /one\.csv/);
		open("draft-one");
		await harness.waitFor(() => subject().value === "one", "the first draft");
		await harness.waitFor(() => /one\.csv/.test(harness.text()), "its file");
	});
});

describe("a new message that is left before it has an id", () => {
	it("is created and sent itself after a slow autosave", async () => {
		await mount(undefined);
		const release = holdFirstWrite();
		newMessage("New first");
		await harness.waitFor(() => writes().length === 1, "the autosave", 4000);
		harness.type(subject(), "New last");
		press("Send");
		await openTwo();
		await release();

		assert.deepEqual(sent, ["draft-new-2"]);
		assert.deepEqual(subjects(), ["New last", "one", "two"]);
		assertTwoIsUntouched();
	});

	it("is saved when the save had not started yet, and leaves nothing in the other one", async () => {
		await mount(undefined);
		newMessage("New and left");
		press("Cc");
		addTo("Cc", "copy@example.com");
		await openTwo();
		assert.doesNotMatch(harness.text(), /copy@example\.com/);
		await harness.wait(AUTOSAVE_MS);

		assert.deepEqual(subjects(), ["New and left", "one", "two"]);
		assertTwoIsUntouched();
	});

	it("stays apart from the next new message", async () => {
		await mount(undefined);
		const release = holdFirstWrite();
		newMessage("New one");
		await harness.waitFor(() => writes().length === 1, "the autosave", 4000);
		press("Send");
		await openTwo();
		open(undefined);
		await harness.wait(50);
		assert.equal(subject().value, "");
		newMessage("New two");
		await release();
		await harness.wait(AUTOSAVE_MS);

		assert.deepEqual(sent, ["draft-new-2"]);
		assert.deepEqual(subjects(), ["New one", "New two", "one", "two"]);
		assert.equal(subject().value, "New two");
	});

	it("has its last text when it is opened again before that is saved", async () => {
		await mount(undefined);
		let created = () => {};
		const creating = new Promise<undefined>((resolve) => {
			created = () => resolve(undefined);
		});
		let updated = () => {};
		const updating = new Promise<undefined>((resolve) => {
			updated = () => resolve(undefined);
		});
		hold = (call) => {
			if (!isWrite(call)) return;
			return call.method === "POST" ? creating : updating;
		};
		newMessage("New first");
		await harness.waitFor(() => writes().length === 1, "the autosave", 4000);
		harness.type(subject(), "New last");
		await openTwo();
		created();
		await harness.waitFor(() => stored.has("draft-new-2"), "the new draft");
		await harness.wait(50);
		open("draft-new-2");
		await harness.waitFor(() => subject().value !== "", "the new message");

		assert.equal(subject().value, "New last");
		updated();
		await harness.wait(AUTOSAVE_MS);
		assert.deepEqual(subjects(), ["New last", "one", "two"]);
	});

	it("has its last text when a search changed the address while it was written", async () => {
		await mount(undefined);
		newMessage("New first");
		window.history.replaceState(null, "", "/?q=invoice");
		harness.type(subject(), "New last");
		await harness.waitFor(() => stored.has("draft-new-2"), "the save", 4000);
		await openTwo();
		open("draft-new-2");
		await harness.waitFor(() => /^New/.test(subject().value), "the message");
		window.history.replaceState(null, "", "/");

		assert.equal(subject().value, "New last");
	});

	it("keeps its text when the next new message is discarded and its save fails", async () => {
		await mount(undefined);
		const release = holdFirstWrite(httpError(500));
		newMessage("New one");
		await harness.waitFor(() => writes().length === 1, "the autosave", 4000);
		await openTwo();
		open(undefined);
		await harness.wait(50);
		assert.equal(subject().value, "");
		harness.click(harness.byLabel("Discard"));
		await release();
		assert.match(harness.text(), /Couldn't save draft/);
		await openTwo();
		open(undefined);
		await harness.waitFor(() => subject().value === "New one", "its text");
		await harness.wait(AUTOSAVE_MS);
		assert.deepEqual(subjects(), ["New one", "one", "two"]);
	});

	it("is not offered again while it is being sent", async () => {
		await mount(undefined);
		const release = holdFirstWrite();
		newMessage("On its way");
		press("Send");
		close(true);
		close(false);
		await harness.wait(50);
		assert.equal(subject().value, "");
		await release();
		await harness.wait(AUTOSAVE_MS);

		assert.deepEqual(sent, ["draft-new-2"]);
		assert.deepEqual(subjects(), ["On its way", "one", "two"]);
		assert.equal(subject().value, "");
	});

	it("is one draft when Compose is pressed after it closed during its first save", async () => {
		await mount(undefined);
		const release = holdFirstWrite();
		newMessage("Closed early");
		await harness.waitFor(() => writes().length === 1, "the autosave", 4000);
		close(true);
		close(false);
		await harness.wait(AUTOSAVE_MS);
		await release();

		assert.equal(subject().value, "");
		assert.deepEqual(subjects(), ["Closed early", "one", "two"]);
	});

	it("comes back when it could not be sent after the composer was closed", async () => {
		await mount(undefined);
		const release = holdFirstWrite(httpError(500));
		newMessage("Not sent");
		press("Send");
		close(true);
		await release();
		assert.match(harness.text(), /"Not sent" wasn't sent\./);
		close(false);
		await harness.waitFor(() => subject().value === "Not sent", "its text");
		harness.click(harness.byLabel("Discard"));
		press("Discard");
		assert.equal(closed, 1);
	});

	it("is thrown away without a question while its save is slow", async () => {
		await mount(undefined);
		const release = holdFirstWrite();
		newMessage("Not wanted");
		await harness.waitFor(() => writes().length === 1, "the autosave", 4000);
		harness.click(harness.byLabel("Discard"));
		assert.equal(closed, 1);
		await release();

		assert.deepEqual(subjects(), ["one", "two"]);
		assert.equal(openId, undefined);
	});
});
