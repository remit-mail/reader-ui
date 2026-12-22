/**
 * What one app start asks of the server: the settings once, and one sync of
 * each account. Rendered in StrictMode, as the shell renders the app.
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, RouterProvider } from "@tanstack/react-router";
import { createElement, StrictMode } from "react";
import { __resetStaleAccountSyncGuard } from "../hooks/useStaleAccountSync";
import { createShellQueryClient } from "../shell/query-client";
import { createDomHarness } from "../test-support/dom";
import {
	makeAccount,
	makeConfig,
	makeSidebar,
	makeUserSettings,
} from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";
import { noopTelemetry } from "./telemetry";

// The router reads `self` at construction; the shared jsdom globals stop at
// `window`.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;
globalThis.ResizeObserver = class {
	observe() {}
	unobserve() {}
	disconnect() {}
};
globalThis.__REMIT_CONFIG__ = {
	apiUrl: "http://localhost",
	updateMode: "managed",
};
const { createAppRouter } = await import("../router");

for (const entry of ["/mail/inbox", "/calendar/week/2026-12-22"]) {
	test(`opening ${entry} loads the settings once and syncs each account once`, async (t) => {
		// One account that synced just now and one that never did.
		const accounts = [
			makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() }),
			makeAccount({ accountId: "acc-2" }),
		];
		let answerConfig = () => {};
		const mounted = new Promise<void>((resolve) => {
			answerConfig = resolve;
		});
		const http = mockFetch(async ({ path, method }) => {
			if (path === "/config") {
				await mounted;
				return makeConfig(accounts);
			}
			if (path === "/settings") return makeUserSettings();
			if (path === "/sidebar") return makeSidebar([]);
			if (path.endsWith("/sync/status"))
				return {
					accountId: path.split("/")[2],
					syncPhase: "complete",
					mailboxes: [],
				};
			if (method === "POST") return { triggered: true, requestedAt: 1 };
			return { items: [] };
		});
		const queryClient = createShellQueryClient(false);
		const router = createAppRouter(
			queryClient,
			noopTelemetry,
			createMemoryHistory({ initialEntries: [entry] }),
		);
		const dom = createDomHarness({ queryClient, viewportWidth: 1600 });
		t.after(() => {
			dom.close();
			http.restore();
			__resetStaleAccountSyncGuard();
		});

		await router.load();
		// Everything inside StrictMode, as in the shell: a provider outside it would
		// keep watching the settings while the app remounts.
		dom.render(
			createElement(
				StrictMode,
				null,
				createElement(
					QueryClientProvider,
					{ client: queryClient },
					createElement(RouterProvider, { router }),
				),
			),
		);
		await dom.waitFor(() => dom.text() !== "");
		answerConfig();
		const synced = () =>
			http.calls
				.filter(({ path }) => path.endsWith("/sync"))
				.map(({ path }) => path);
		await dom.waitFor(() => synced().length >= accounts.length);
		await dom.wait(50);

		assert.equal(http.to("/config").length, 1);
		assert.deepEqual(synced(), [
			"/accounts/acc-1/sync",
			"/accounts/acc-2/sync",
		]);
	});
}
