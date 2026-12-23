/**
 * What one app start asks of the server: the settings once, and one sync of
 * each account, also when the reader moves to the other screen while those
 * syncs are open. Rendered in StrictMode, as the shell renders the app.
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, createElement, StrictMode } from "react";
import {
	createAppRouter,
	createDomHarness,
	createMemoryHistory,
	RouterProvider,
} from "../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeUserSettings,
} from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";
import { noopTelemetry } from "./telemetry";

const { createShellQueryClient } = await import("../shell/query-client");
const { ErrorBannerProvider } = await import(
	"../components/ui/ErrorBannerProvider"
);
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
					createElement(
						ErrorBannerProvider,
						null,
						createElement(RouterProvider, { router }),
					),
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

for (const [path, asked] of [
	["/mail/inbox", ["/threads?muted=false&order=desc"]],
	["/mail/inbox?q=invoice", []],
] as const) {
	test(`${path} asks for ${asked.length ? "its rows" : "nothing but its search"} before it draws`, async (t) => {
		const http = mockFetch(({ path }) =>
			path === "/config" ? makeConfig([]) : { items: [] },
		);
		t.after(() => http.restore());
		const router = createAppRouter(
			createShellQueryClient(false),
			noopTelemetry,
			createMemoryHistory({ initialEntries: [path] }),
		);

		await router.load();

		assert.deepEqual(
			http.to("/threads").map(({ url }) => url.slice(url.indexOf("/threads"))),
			asked,
		);
	});
}

test("a folder opened while the inbox's list hangs gets the sidebar", async (t) => {
	const http = mockFetch(({ path, url }) => {
		if (path === "/config")
			return makeConfig([
				makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() }),
			]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({ mailboxId: "work", fullPath: "Work", unseenCount: 5 }),
			]);
		if (path.endsWith("/sync/status"))
			return { accountId: "acc-1", syncPhase: "complete", mailboxes: [] };
		if (path === "/threads" && !url.includes("results=false"))
			return new Promise(() => {});
		return { items: [] };
	});
	const queryClient = createShellQueryClient(false);
	const router = createAppRouter(
		queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: ["/mail/inbox"] }),
	);
	const dom = createDomHarness({ queryClient, viewportWidth: 1600 });
	t.after(() => {
		dom.close();
		http.restore();
	});
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	await dom.waitFor(() => dom.query(`[aria-label="${MAIL.control}"]`) !== null);
	assert.equal(http.to("/sidebar").length, 0, "the list is open");

	await act(() =>
		router.navigate({
			to: "/mail/$mailboxId",
			params: { mailboxId: "work" },
		}),
	);

	const row = () => dom.query('a[href$="/mail/work"]')?.textContent;
	await dom.waitFor(() => row() === "Work5");
});
