/**
 * Coming back to a tab always leaves the poll loop with a next tick (#1031).
 *
 * A tick that fires while the tab is hidden deliberately does not reschedule —
 * `visibilitychange` is the only thing that resumes the loop. While that resume
 * was itself conditional on a poll being due, the resume could be skipped for
 * good: press refresh (which opens the hot 30s window), hide the tab shortly
 * after a hot tick, let the window lapse while away, and the return is measured
 * against the ambient interval the tab never slept through. Nothing re-armed,
 * and the tab stopped polling until the account list changed or the layout
 * remounted.
 *
 * At the default the ambient and hot intervals are equal and the loop is safe
 * either way, so these drive a deployment that lengthened
 * `mailboxPollIntervalSeconds` — the only shape where the bug is reachable.
 */

import assert from "node:assert/strict";
import {
	afterEach,
	beforeEach,
	describe,
	mock,
	type TestContext,
	test,
} from "node:test";
import { syncOperationsGetSyncStatusQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapConfigDescriptionResponse,
	RemitImapConnectionState,
	RemitImapSyncPhase,
} from "@remit/api-http-client/types.gen.ts";
import { QueryObserver } from "@tanstack/react-query";
import { act, createElement } from "react";
import { ErrorBannerContext } from "../components/ui/error-banner-context";
import type { PushErrorInput } from "../components/ui/error-banners";
import { configOptions } from "../lib/config-options";
import {
	__resetHotSyncWindow,
	HOT_POLL_INTERVAL_MS,
	HOT_WINDOW_MS,
	startHotSyncWindow,
} from "../lib/hot-sync-window";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { makeAccount } from "../test-support/fixtures";
import { type HttpMock, mockFetch } from "../test-support/http";

const ACCOUNT_ID = "acc-1";
const AMBIENT_SECONDS = 600;
const AMBIENT_MS = AMBIENT_SECONDS * 1000;
const T0 = 1_700_000_000_000;

// The hook resolves the ambient interval once, at module load, so the config has
// to be in place before it is imported.
globalThis.__REMIT_CONFIG__ = {
	mailboxPollIntervalSeconds: String(AMBIENT_SECONDS),
};
const {
	__resetStaleAccountSyncGuard,
	POLL_CONCURRENCY,
	POLL_INTERVAL_MS,
	useOpeningSync,
} = await import("./useStaleAccountSync.js");
const { FRESHNESS_POLL_MS, MailFreshnessProvider, useMailFreshness } =
	await import("../lib/mail-freshness.js");

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

const accounts = [makeAccount({ accountId: ACCOUNT_ID, lastSyncAt: T0 })];
const staleAccounts = [makeAccount({ accountId: ACCOUNT_ID, lastSyncAt: 0 })];

/**
 * jsdom reports "prerender" unless it is pretending to be visual, and the
 * shared environment deliberately does not — so a spec about a tab being looked
 * at has to say so.
 */
const setVisibility = (state: "hidden" | "visible"): void => {
	Object.defineProperty(document, "visibilityState", {
		configurable: true,
		get: () => state,
	});
};

/** Enough microtask turns for a dispatched poll to reach the fetch seam. */
const settle = async (dom: DomHarness): Promise<void> => {
	for (let round = 0; round < 3; round += 1) await dom.flush();
};

const mount = async (): Promise<DomHarness> => {
	http = mockFetch(({ method }) =>
		method === "POST" ? { triggered: true, requestedAt: Date.now() } : {},
	);
	const dom = createDomHarness();
	harness = dom;
	dom.renderApp(
		// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
		createElement(MailFreshnessProvider, { accounts, children: null }),
	);
	await settle(dom);
	return dom;
};

const advance = async (dom: DomHarness, ms: number): Promise<void> => {
	await act(async () => {
		mock.timers.tick(ms);
	});
	await settle(dom);
};

const goVisible = async (dom: DomHarness): Promise<void> => {
	setVisibility("visible");
	dom.dispatch(dom.document, new Event("visibilitychange"));
	await settle(dom);
};

const goHidden = async (dom: DomHarness): Promise<void> => {
	setVisibility("hidden");
	dom.dispatch(dom.document, new Event("visibilitychange"));
	await settle(dom);
};

/** Every background sync this tab has fired after the one it opened with. */
const polls = (): number => (http?.to(`/${ACCOUNT_ID}/sync`).length ?? 0) - 1;

describe("the poll loop across hide and show, on a long ambient interval", () => {
	beforeEach(() => {
		mock.timers.enable({ apis: ["setTimeout", "Date"], now: T0 });
	});

	afterEach(() => {
		mock.timers.reset();
		harness?.close();
		harness = undefined;
		http?.restore();
		http = undefined;
		__resetHotSyncWindow();
		__resetStaleAccountSyncGuard();
		Reflect.deleteProperty(document, "visibilityState");
	});

	test("the deployment under test really is on a lengthened interval", () => {
		assert.equal(POLL_INTERVAL_MS, AMBIENT_MS);
	});

	test("keeps polling after a refresh press, a hidden hot window and a return", async () => {
		setVisibility("visible");
		const dom = await mount();

		// The press: the hot window opens and the loop drops onto its cadence.
		act(() => startHotSyncWindow());
		await advance(dom, HOT_POLL_INTERVAL_MS);
		assert.equal(polls(), 1, "the hot cadence polled once");

		// Away before the next hot tick, and back only after the window lapsed.
		await goHidden(dom);
		await advance(dom, HOT_WINDOW_MS);
		assert.equal(polls(), 1, "a hidden tab polled");

		await goVisible(dom);
		assert.equal(
			polls(),
			1,
			"the return polled a tab that is not due on the ambient interval",
		);

		await advance(dom, AMBIENT_MS);
		assert.equal(polls(), 2, "the tab came back with no tick scheduled");
	});

	test("polls on return once the ambient interval has passed", async () => {
		setVisibility("visible");
		const dom = await mount();

		await goHidden(dom);
		await advance(dom, AMBIENT_MS);
		assert.equal(polls(), 0, "a hidden tab polled");

		await goVisible(dom);
		assert.equal(polls(), 1, "a tab due a poll did not catch up on return");

		await advance(dom, AMBIENT_MS);
		assert.equal(polls(), 2, "the catch-up left no next tick behind it");
	});
});

const syncPath = { path: { accountId: ACCOUNT_ID } };
const statusKey = syncOperationsGetSyncStatusQueryKey(syncPath);

const reading = (syncPhase: RemitImapSyncPhase, syncRequestedAt: number) => ({
	accountId: ACCOUNT_ID,
	syncPhase,
	syncRequestedAt,
	mailboxes: [],
});

const seedStatus = (
	dom: DomHarness,
	syncPhase: RemitImapSyncPhase,
	syncRequestedAt: number,
): void => {
	act(() => {
		dom.queryClient.setQueryData(
			statusKey,
			reading(syncPhase, syncRequestedAt),
		);
	});
};

const settingsWith = (connectionState: RemitImapConnectionState) =>
	({
		accounts: [makeAccount({ accountId: ACCOUNT_ID, connectionState })],
	}) as RemitImapConfigDescriptionResponse;

const mountStale = async (t: TestContext) => {
	const dom = createDomHarness();
	const fetch = mockFetch(({ path }) =>
		path.endsWith("/config")
			? settingsWith("reauth_required")
			: { triggered: true, requestedAt: T0 },
	);
	const pushError = t.mock.fn((_input: PushErrorInput) => "banner");
	const solved = t.mock.fn();
	t.after(() => {
		dom.close();
		fetch.restore();
		__resetStaleAccountSyncGuard();
	});
	seedStatus(dom, "error", T0 - 1);
	dom.renderApp(
		createElement(
			ErrorBannerContext.Provider,
			{
				value: {
					errors: [],
					pushError,
					dismissError: () => {},
					solved,
					clearAll: () => {},
				},
			},
			createElement(MailFreshnessProvider, {
				accounts: staleAccounts,
				// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
				children: null,
			}),
		),
	);
	await dom.waitFor(() => fetch.to("/sync").length === 1);
	await dom.flush();
	return { dom, fetch, pushError, solved };
};

test("an old error and a round that never starts leave nothing to handle", async (t) => {
	mock.timers.enable({ apis: ["setTimeout", "Date"], now: T0 });
	t.after(() => {
		mock.timers.reset();
		Reflect.deleteProperty(document, "visibilityState");
	});
	setVisibility("visible");
	const { dom, fetch, pushError } = await mountStale(t);

	await advance(dom, AMBIENT_MS);
	assert.equal(fetch.to("/sync").length, 2);
	assert.equal(fetch.to("/sync/status").length, 0);
	assert.equal(pushError.mock.callCount(), 0);
});

test("the third failed round in a row raises one banner, and one that works takes it down", async (t) => {
	const { dom, pushError, solved } = await mountStale(t);

	for (const round of [0, 1, 1]) {
		seedStatus(dom, "error", T0 + round);
		await dom.wait(1);
	}
	assert.equal(pushError.mock.callCount(), 0);

	for (const round of [2, 3]) {
		seedStatus(dom, "error", T0 + round);
		await dom.wait(1);
	}
	assert.deepEqual(
		pushError.mock.calls.map((call) => call.arguments),
		[
			[
				{
					title: `Couldn't sync ${staleAccounts[0]?.email}`,
					detail: "Sync failed for this account",
					error: undefined,
					unsolved: { wanted: "synced", ids: [ACCOUNT_ID] },
				},
			],
		],
	);
	assert.equal(solved.mock.callCount(), 0);

	seedStatus(dom, "complete", T0 + 4);
	await dom.wait(1);
	assert.deepEqual(
		solved.mock.calls.map((call) => call.arguments),
		[["synced", [ACCOUNT_ID]]],
	);
});

test("an account that waits for a sign-in says so at the first failed round", async (t) => {
	const { dom, pushError } = await mountStale(t);
	dom.queryClient.setQueryData(
		configOptions().queryKey,
		settingsWith("reauth_required"),
	);

	for (const round of [0, 1, 2]) {
		seedStatus(dom, "error", T0 + round);
		await dom.wait(1);
	}

	assert.equal(pushError.mock.callCount(), 1);
	assert.match(
		pushError.mock.calls[0]?.arguments[0].detail ?? "",
		/Open Settings › Accounts to sign in again/,
	);
});

test("a sign-in that ended while the app was open is read from the settings at the third failed round", async (t) => {
	const { dom, fetch, pushError } = await mountStale(t);
	dom.queryClient.setQueryData(
		configOptions().queryKey,
		settingsWith("authenticated"),
	);
	// The mail layout reads them for as long as it is open.
	t.after(
		new QueryObserver(dom.queryClient, configOptions()).subscribe(() => {}),
	);

	for (const round of [0, 1]) {
		seedStatus(dom, "error", T0 + round);
		await dom.wait(1);
	}
	assert.equal(fetch.to("/config").length, 0);

	seedStatus(dom, "error", T0 + 2);
	await dom.waitFor(() => pushError.mock.callCount() === 1);
	assert.match(
		pushError.mock.calls[0]?.arguments[0].detail ?? "",
		/The sign-in ended/,
	);
});

test("the provider sends one status request per ambient or hot interval", async (t) => {
	mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: T0 });
	const dom = createDomHarness();
	const fetch = mockFetch(() => reading("complete", T0 - 1));
	const press = new AbortController();
	t.after(() => {
		press.abort();
		dom.close();
		fetch.restore();
		__resetHotSyncWindow();
		mock.timers.reset();
	});
	function Refresh() {
		const { beginPress } = useMailFreshness();
		return createElement("button", {
			type: "button",
			onClick: () => {
				startHotSyncWindow();
				beginPress(ACCOUNT_ID, () => {}, press.signal);
			},
		});
	}
	seedStatus(dom, "complete", T0 - 1);
	dom.renderApp(
		createElement(MailFreshnessProvider, {
			accounts,
			// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
			children: createElement(Refresh),
		}),
	);
	const requests = () => fetch.to("/sync/status").length;
	await advance(dom, FRESHNESS_POLL_MS - 1);
	assert.equal(requests(), 0);
	await advance(dom, 1);
	assert.equal(requests(), 1);

	dom.click(dom.byText("button", ""));
	await settle(dom);
	assert.equal(requests(), 2);
	await advance(dom, 1999);
	assert.equal(requests(), 2);
	await advance(dom, 1);
	assert.equal(requests(), 3);
	await advance(dom, 2000);
	assert.equal(requests(), 4);
});

test("the opening syncs and a poll share one limit", async (t) => {
	const accounts = Array.from({ length: POLL_CONCURRENCY + 1 }, (_, index) =>
		makeAccount({ accountId: `many-${index}` }),
	);
	const open: (() => void)[] = [];
	const fetch = mockFetch(async ({ method }) => {
		if (method !== "POST") return {};
		await new Promise<void>((resolve) => open.push(resolve));
		return { triggered: true, requestedAt: T0 };
	});
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		fetch.restore();
		__resetStaleAccountSyncGuard();
	});
	const sent = () => fetch.to("/sync").length;
	dom.renderApp(
		// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
		createElement(MailFreshnessProvider, { accounts, children: null }),
	);
	await dom.waitFor(() => sent() === POLL_CONCURRENCY);
	open.shift()?.();
	await dom.waitFor(() => sent() === POLL_CONCURRENCY + 1);

	// The connection returning polls every account. The one that finished is due
	// again, and waits for a place.
	dom.dispatch(window, new Event("online"));
	await settle(dom);
	assert.equal(open.length, POLL_CONCURRENCY, "syncs open at once");

	open.shift()?.();
	await dom.waitFor(() => sent() === POLL_CONCURRENCY + 2);
	for (const finish of open) finish();
	await settle(dom);
});

test("a screen opened offline asks for its opening sync once the connection returns", async (t) => {
	let onLine = false;
	Object.defineProperty(navigator, "onLine", {
		configurable: true,
		get: () => onLine,
	});
	const fetch = mockFetch(() => ({ triggered: true, requestedAt: T0 }));
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		fetch.restore();
		__resetStaleAccountSyncGuard();
		Reflect.deleteProperty(navigator, "onLine");
	});
	function Screen() {
		useOpeningSync(accounts);
		return null;
	}
	dom.renderApp(createElement(Screen));
	await settle(dom);
	assert.equal(fetch.to("/sync").length, 0);

	onLine = true;
	dom.dispatch(window, new Event("online"));
	await settle(dom);
	dom.dispatch(window, new Event("online"));
	await settle(dom);
	assert.equal(fetch.to("/sync").length, 1);
});
