import assert from "node:assert/strict";
import { it } from "node:test";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { act, createElement } from "react";
import { useSaveDraft } from "../../hooks/useSaveDraft";
import {
	checkSession,
	installOfflineRuntime,
	offerOffline,
} from "../../lib/offline-runtime";
import { OFFLINE_FORMAT } from "../../lib/offline-store";
import { createDomHarness } from "../../test-support/dom";
import { mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";
import "../../lib/client";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;
Object.defineProperty(globalThis, "sessionStorage", {
	configurable: true,
	value: window.sessionStorage,
});

const account = {
	accountId: "acc-1",
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

const options = { sessionUrl: "/api/session", reauthenticate: () => {} };

it("keeps the composer read-only and writes nothing while the session check is refused without the runtime", async (t) => {
	offerOffline(options);
	const http = mockFetch((call) => {
		if (call.path === "/api/session")
			return new Response(null, { status: 401 });
		if (call.path.endsWith("/config")) return { accounts: [account] };
		return {
			outboxMessageId: "draft-one",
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
	});
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	assert.equal(await checkSession(), null);
	dom.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ComposeProvider,
				null,
				createElement(ComposeForm, {
					mode: "new",
					account,
					outboxMessageId: "draft-one",
					onDraftCreated: () => undefined,
					onClose: () => undefined,
					closeRequestRef: { current: null },
				}),
			),
		}),
	);
	await dom.waitFor(
		() =>
			dom.query<HTMLInputElement>("input[data-subject-field]")?.value ===
			"Saved subject",
		"the draft is visible",
	);
	assert.ok(dom.query("input[data-subject-field]")?.closest("[inert]"));
	await dom.wait(2200);
	assert.deepEqual(
		http.calls.filter((call) => call.method !== "GET").map((call) => call.path),
		[],
	);
});

it("keeps a save's edits under the remembered partition while the runtime is unverified", async (t) => {
	const runtime = installOfflineRuntime(options);
	runtime.state = {
		verified: false,
		partition: {
			key: "tenant-a",
			generation: "generation-a",
			epoch: "epoch-a",
			format: OFFLINE_FORMAT,
		},
	};
	const http = mockFetch(() => new Response(null, { status: 401 }));
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
		(Reflect.get(runtime, "channel") as BroadcastChannel).close();
		window.sessionStorage.clear();
	});
	let saveNow!: ReturnType<typeof useSaveDraft>["saveImmediately"];
	function Writer() {
		saveNow = useSaveDraft({
			outboxMessageId: "draft-one",
			onDraftCreated: () => undefined,
		}).saveImmediately;
		return null;
	}
	dom.renderApp(createElement(Writer));
	await dom.flush();
	await act(async () => {
		await saveNow({
			accountId: "acc-1",
			toAddresses: ["friend@example.com"],
			subject: "Typed during the boot check",
		});
	});
	const kept = JSON.parse(
		window.sessionStorage.getItem("remit:unsaved-draft:draft-one") ?? "{}",
	);
	assert.equal(kept.partitionKey, "tenant-a");
	assert.equal(kept.edits?.subject, "Typed during the boot check");
});
