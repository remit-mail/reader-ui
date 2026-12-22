/**
 * What one app start asks of the server: the settings once, and one sync of
 * each account, also when the reader moves to the other screen while those
 * syncs are open. Rendered in StrictMode, as the shell renders the app.
 */

import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, createElement, StrictMode } from "react";
import {
	makeAccount,
	makeConfig,
	makeSidebar,
	makeUserSettings,
} from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";
import { noopTelemetry } from "./telemetry";

// Under Node the router loads its server build, which draws one route and
// ignores every navigation. This takes the browser build, so whatever imports
// the router is imported after it.
registerHooks({
	resolve: (specifier, context, nextResolve) => {
		const resolved = nextResolve(specifier, context);
		return specifier === "@tanstack/router-core/isServer"
			? { ...resolved, url: new URL("client.js", resolved.url).href }
			: resolved;
	},
});
// The router reads `self` at construction; the shared jsdom globals stop at
// `window`.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;
globalThis.scrollTo = () => {};
globalThis.ResizeObserver = class {
	observe() {}
	unobserve() {}
	disconnect() {}
};
globalThis.__REMIT_CONFIG__ = {
	apiUrl: "http://localhost",
	updateMode: "managed",
};
const { createMemoryHistory, RouterProvider } = await import(
	"@tanstack/react-router"
);
const { createAppRouter } = await import("../router");
const { createShellQueryClient } = await import("../shell/query-client");
const { createDomHarness } = await import("../test-support/dom");
const { __resetStaleAccountSyncGuard, POLL_CONCURRENCY } = await import(
	"../hooks/useStaleAccountSync"
);
const { configOptions } = await import("./config-options");

const MAIL = { path: "/mail/inbox", control: "Refresh unified inbox" };
const CALENDAR = { path: "/calendar/week/2026-12-22", control: "Next week" };

const held = () => {
	let release = () => {};
	const until = new Promise<void>((resolve) => {
		release = resolve;
	});
	return { until, release: () => release() };
};

for (const [first, second] of [
	[MAIL, CALENDAR],
	[CALENDAR, MAIL],
]) {
	test(`${first.path} and then ${second.path} load the settings once and sync each account once`, async (t) => {
		// One more than may sync at a time. Only the first synced before.
		const accounts = Array.from({ length: POLL_CONCURRENCY + 1 }, (_, index) =>
			makeAccount({
				accountId: `acc-${index}`,
				lastSyncAt: index === 0 ? Date.now() : undefined,
			}),
		);
		const settings = held();
		const syncs = held();
		const http = mockFetch(async ({ path, method }) => {
			if (path === "/config") {
				await settings.until;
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
			if (method === "POST") {
				await syncs.until;
				return { triggered: true, requestedAt: 1 };
			}
			return { items: [] };
		});
		const queryClient = createShellQueryClient(false);
		const router = createAppRouter(
			queryClient,
			noopTelemetry,
			createMemoryHistory({ initialEntries: [first.path] }),
		);
		const dom = createDomHarness({ queryClient, viewportWidth: 1600 });
		t.after(() => {
			dom.close();
			http.restore();
			__resetStaleAccountSyncGuard();
		});
		const synced = () => http.to("/sync").map(({ path }) => path);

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
		settings.release();
		await dom.waitFor(() => synced().length === POLL_CONCURRENCY);

		// A minute later, past the query client's own 30 seconds.
		queryClient.setQueryData(configOptions().queryKey, (config) => config, {
			updatedAt: Date.now() - 60_000,
		});
		await act(() => router.navigate({ to: second.path }));
		await dom.waitFor(
			() => dom.query(`[aria-label="${second.control}"]`) !== null,
		);
		assert.equal(synced().length, POLL_CONCURRENCY, "the move sent a sync");

		syncs.release();
		await dom.waitFor(() => synced().length > POLL_CONCURRENCY);
		assert.deepEqual(
			synced(),
			accounts.map(({ accountId }) => `/accounts/${accountId}/sync`),
		);
		assert.ok(
			http.to("/sync").every(({ signal }) => !signal?.aborted),
			"the move aborted an open sync",
		);
		assert.equal(http.to("/config").length, 1);
	});
}
