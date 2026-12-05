import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { createElement, useState } from "react";
import { beginSignOut, resetSignedOut } from "../../lib/signed-out";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";
import "../../lib/client";

const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

const draft = (outboxMessageId: string, subject: string) => ({
	outboxMessageId,
	accountId: "acc-1",
	fromAddress: account.email,
	toAddresses: ["friend@example.com"],
	attachments: [],
	ccAddresses: [],
	bccAddresses: [],
	references: [],
	subject,
	textBody: "Saved body.",
	status: "draft",
});

const keep = (path: string, partitionKey: string, subject: string) =>
	window.sessionStorage.setItem(
		`remit:unsaved-draft:${path}`,
		JSON.stringify({
			partitionKey,
			edits: { toAddresses: ["friend@example.com"], subject },
		}),
	);

const kept = (path: string) =>
	window.sessionStorage.getItem(`remit:unsaved-draft:${path}`);

const json = (body: unknown, partition: string) =>
	new Response(JSON.stringify(body), {
		headers: {
			"content-type": "application/json",
			"x-remit-partition": partition,
		},
	});

let harness: DomHarness | undefined;
let http: HttpMock | undefined;
let switchTo: (id: string) => void = () => undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
	window.sessionStorage.clear();
	resetSignedOut();
});

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
Object.defineProperty(globalThis, "sessionStorage", {
	configurable: true,
	value: window.sessionStorage,
});

const router = (): AnyRouter =>
	createRouter({
		routeTree: createRootRoute(),
		history: createMemoryHistory({ initialEntries: ["/"] }),
	}) as unknown as AnyRouter;

function Composer({ first }: { first: string }) {
	const [id, setId] = useState(first);
	switchTo = setId;
	return createElement(ComposeForm, {
		mode: "new",
		account,
		outboxMessageId: id,
		onDraftCreated: setId,
		onClose: () => undefined,
		closeRequestRef: { current: null },
	});
}

const mount = (
	first: string,
	answer: (path: string) => Response | Promise<Response>,
) => {
	http = mockFetch((call) =>
		call.path.endsWith("/config")
			? json({ accounts: [account] }, "P")
			: answer(call.path),
	);
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: router(),
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ComposeProvider,
				null,
				createElement(Composer, { first }),
			),
		}),
	);
};

const subject = (): string =>
	harness?.query<HTMLInputElement>("input[data-subject-field]")?.value ??
	harness?.query<HTMLInputElement>("[data-subject-field] input")?.value ??
	"";

describe("edits kept across a renewal without the offline runtime", () => {
	it("restores them under the partition the first response names", async () => {
		window.history.replaceState(null, "", "/draft/a");
		keep("/draft/a", "P", "Kept subject");
		mount("a", () => json(draft("a", "Saved subject"), "P"));
		await harness?.waitFor(() => subject() !== "", "the draft opened");
		assert.equal(subject(), "Kept subject");
	});

	it("deletes them and shows nothing when the first response names another partition", async () => {
		window.history.replaceState(null, "", "/draft/a");
		keep("/draft/a", "Q", "Another person's text");
		mount("a", () => json(draft("a", "Saved subject"), "P"));
		await harness?.waitFor(() => subject() !== "", "the draft opened");
		assert.equal(subject(), "Saved subject");
		assert.equal(kept("/draft/a"), null);
	});

	it("restores nothing into another draft opened while the first was loading", async () => {
		window.history.replaceState(null, "", "/draft/a");
		keep("/draft/a", "P", "Kept for a");
		mount("a", (path) =>
			path.endsWith("/a")
				? new Promise<Response>(() => {})
				: json(draft("b", "Saved b"), "P"),
		);
		await harness?.wait(50);
		window.history.replaceState(null, "", "/draft/b");
		switchTo("b");
		await harness?.waitFor(() => subject() !== "", "draft b opened");
		assert.equal(subject(), "Saved b");
	});
});

describe("edits waiting out the autosave debounce", () => {
	const typeThenHide = async () => {
		window.history.replaceState(null, "", "/draft/a");
		mount("a", () => json(draft("a", "Saved subject"), "P"));
		await harness?.waitFor(() => subject() !== "", "the draft opened");
		const field = harness?.query("input[data-subject-field]");
		if (!field) throw new Error("the subject field is not mounted");
		harness?.type(field, "Typed just now");
		await harness?.flush();
		window.dispatchEvent(new Event("pagehide"));
	};

	it("are kept on pagehide", async () => {
		await typeThenHide();
		assert.equal(
			JSON.parse(kept("/draft/a") ?? "{}").edits?.subject,
			"Typed just now",
		);
	});

	it("are not kept on pagehide during a sign-out", async () => {
		beginSignOut();
		await typeThenHide();
		assert.equal(kept("/draft/a"), null);
	});
});
