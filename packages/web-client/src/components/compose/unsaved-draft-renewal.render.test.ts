import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { act, createElement } from "react";
import { useSaveDraft } from "../../hooks/useSaveDraft";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ErrorBannerProvider } from "../ui/ErrorBannerProvider";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";

const ID = "ob-1";
const KEY = `remit-unsaved-draft:${ID}`;
const AUTOSAVE_DEBOUNCE_MS = 2000;

const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

const stored = {
	outboxMessageId: ID,
	accountId: "acc-1",
	fromAddress: account.email,
	toAddresses: ["friend@example.com"],
	attachments: [],
	ccAddresses: [],
	bccAddresses: [],
	references: [],
	subject: "Saved subject",
	textBody: "Saved body.",
	status: "draft",
};

const kept = {
	accountId: "acc-1",
	toAddresses: ["friend@example.com"],
	subject: "Typed before the renewal",
	textBody: "Typed body.",
};

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
	window.sessionStorage.clear();
	window.localStorage.removeItem("remit-signed-out-at");
});

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const rootRoute = createRootRoute();
const mailboxRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/mail/$mailboxId",
	validateSearch: (search: Record<string, unknown>) => search,
});
const testRouter = (): AnyRouter =>
	createRouter({
		routeTree: rootRoute.addChildren([mailboxRoute]),
		history: createMemoryHistory({ initialEntries: ["/mail/mbx-1"] }),
	}) as unknown as AnyRouter;

const writes = () =>
	(http?.calls ?? []).filter(
		(call) => call.method === "PATCH" || call.method === "POST",
	);

const subject = (): string =>
	harness?.query<HTMLInputElement>("[data-subject-field] input")?.value ??
	harness?.query<HTMLInputElement>("input[data-subject-field]")?.value ??
	"";

const mountComposer = async (): Promise<void> => {
	http = mockFetch(async (call) => {
		if (call.path.endsWith("/config")) return { accounts: [account] };
		return stored;
	});
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: testRouter(),
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ComposeProvider,
				null,
				createElement(ComposeForm, {
					mode: "new",
					account,
					outboxMessageId: ID,
					onDraftCreated: () => undefined,
					onClose: () => undefined,
					closeRequestRef: { current: null },
				}),
			),
		}),
	);
	await harness.waitFor(() => subject() !== "", "the draft opened");
};

describe("a draft kept across a session renewal", () => {
	it("opens on the kept body and writes nothing until the next edit", async () => {
		window.localStorage.setItem(
			"remit-signed-out-at",
			String(Date.now() - 60_000),
		);
		window.sessionStorage.setItem(
			KEY,
			JSON.stringify({ data: kept, at: Date.now() }),
		);
		await mountComposer();
		assert.equal(subject(), "Typed before the renewal");
		await harness?.wait(AUTOSAVE_DEBOUNCE_MS + 200);
		assert.deepEqual(writes(), []);
		assert.ok(window.sessionStorage.getItem(KEY));
	});

	it("ignores a body kept before the last sign-out", async () => {
		window.sessionStorage.setItem(
			KEY,
			JSON.stringify({ data: kept, at: Date.now() - 60_000 }),
		);
		window.localStorage.setItem("remit-signed-out-at", String(Date.now()));
		await mountComposer();
		assert.equal(subject(), "Saved subject");
		assert.equal(window.sessionStorage.getItem(KEY), null);
	});
});

describe("a draft write", () => {
	const saveOnce = async (answer: () => unknown) => {
		http = mockFetch(answer);
		harness = createDomHarness();
		let save!: ReturnType<typeof useSaveDraft>["saveImmediately"];
		function Probe() {
			save = useSaveDraft({
				outboxMessageId: ID,
				onDraftCreated: () => undefined,
				reopenedUnsaved: false,
			}).saveImmediately;
			return null;
		}
		harness.renderApp(
			createElement(ErrorBannerProvider, null, createElement(Probe)),
		);
		await harness.flush();
		let outcome: unknown;
		await act(async () => {
			outcome = (await save(kept)).outcome;
		});
		return outcome;
	};

	it("keeps the body while the write fails", async () => {
		const outcome = await saveOnce(() => new Response(null, { status: 401 }));
		assert.equal(outcome, "failed");
		assert.deepEqual(
			JSON.parse(window.sessionStorage.getItem(KEY) ?? "{}").data,
			kept,
		);
	});

	it("drops the body once the write succeeds", async () => {
		const outcome = await saveOnce(() => stored);
		assert.equal(outcome, "saved");
		assert.equal(window.sessionStorage.getItem(KEY), null);
	});
});
