import assert from "node:assert/strict";
import { test } from "node:test";
import { BroadcastChannel, locks } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { createElement, type ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { ErrorBannerProvider } from "../components/ui/ErrorBannerProvider";
import { createDomHarness } from "../test-support/dom";
import { mockFetch } from "../test-support/http";
import { recordError } from "./console-errors";
import { OfflineProvider } from "./OfflineProvider";
import { installOfflineRuntime, type OfflineRuntime } from "./offline-runtime";
import {
	__resetRequestBreadcrumbs,
	recordRequest,
} from "./request-breadcrumbs";
import { installSession } from "./session";

const offlineApp = (runtime: OfflineRuntime) =>
	createElement(
		ErrorBannerProvider,
		null,
		createElement(OfflineProvider, {
			runtime,
			gate: ({ children }: { children: ReactNode }) =>
				createElement("section", null, children),
			// biome-ignore lint/correctness/noChildrenProp: no JSX in a `.ts` test, and createElement's variadic children do not satisfy a required prop
			children: "the app",
		}),
	);

const gated = (address: string): boolean => {
	window.history.replaceState(null, "", address);
	return renderToString(offlineApp({} as OfflineRuntime)).includes("<section>");
};

test("the path alone decides whether downloaded mail opens behind the sign-in gate", () => {
	try {
		assert.equal(gated("/mail/inbox"), false);
		assert.equal(gated("/mail/inbox?reauth=1"), false);
		assert.equal(gated("/reset-password/token"), true);
	} finally {
		window.history.replaceState(null, "", "/");
	}
});

test("a session check that fails at startup opens the banner above the app", async (t) => {
	Object.defineProperties(navigator, {
		locks: { value: locks },
		storage: { value: { estimate: async () => ({ usage: 0 }) } },
	});
	const originalChannel = globalThis.BroadcastChannel;
	Object.assign(globalThis, {
		indexedDB,
		BroadcastChannel: class extends BroadcastChannel {
			constructor(name: string) {
				super(name);
				this.unref();
			}
		},
	});
	const options = { sessionUrl: "/api/session" };
	installSession({
		getToken: async () => null,
		signOut: () => {},
		signInUrl: "/",
		stop: () => {},
		...options,
	});
	globalThis.BroadcastChannel = originalChannel;
	const http = mockFetch(() => new Response(null, { status: 503 }));
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});

	const runtime = installOfflineRuntime(options)!;
	runtime.report(new Error("Reported before the page"));
	dom.render(offlineApp(runtime));

	await dom.waitFor(() => dom.text().includes("Session check failed: 503"));
	assert.match(dom.text(), /1 more after this one/);
	assert.match(dom.text(), /Downloads could not be updated.*the app/s);
});

test("a startup that fails is the only notice on the page", async (t) => {
	const dom = createDomHarness({ viewportWidth: 390 });
	t.after(() => dom.close());
	const unreported = [new Error("Session check failed: 503")];
	dom.render(
		offlineApp({
			attachReporter: (report: (error: unknown) => void) => {
				for (const error of unreported.splice(0)) report(error);
				return () => {};
			},
			start: async () => {
				throw new Error("The database did not open");
			},
		} as unknown as OfflineRuntime),
	);
	assert.match(dom.text(), /Session check failed: 503/);
	await dom.waitFor(() =>
		dom.text().includes("Downloaded mail could not be opened"),
	);
	assert.equal(dom.queryAll('[role="alert"]').length, 1);
});

test("a startup that fails says why, and its report holds no mail", async (t) => {
	const accountId = "0a1b2c3d4e5f6g7h8i9j0k1l2";
	recordError('Fatal: "Rent for May" with lease-ada.pdf was not saved');
	recordRequest({
		input: `/api/accounts/${accountId}/mailboxes?from=ada@example.com`,
		response: new Response(null, { status: 503 }),
		durationMs: 5,
	});
	const dom = createDomHarness({ viewportWidth: 390 });
	t.after(() => {
		dom.close();
		__resetRequestBreadcrumbs();
	});
	const report = () => {
		const link = dom.query<HTMLAnchorElement>('a[href*="/issues/new"]')!;
		assert.equal(link.textContent, "Report an issue");
		const { searchParams } = new URL(link.href);
		return `${searchParams.get("title")}\n${searchParams.get("body")}`;
	};
	const assertHoldsNoMail = () => {
		assert.match(report(), /503/);
		assert.doesNotMatch(report(), /ada|example\.com|Rent|lease/i);
		assert.ok(!report().includes(accountId));
	};
	dom.render(
		offlineApp({
			attachReporter: () => () => {},
			start: async () => {
				throw new DOMException(
					`Internal error opening ada@example.com ${accountId}`,
					"UnknownError",
				);
			},
			removeDownloadsAndReload: async () => {
				throw new DOMException("", "QuotaExceededError");
			},
		} as unknown as OfflineRuntime),
	);
	await dom.waitFor(() => dom.text().includes("Internal error opening"));
	assert.match(
		report(),
		/UnknownError: Internal error opening \{email\} \{id\}/,
	);
	assertHoldsNoMail();

	dom.click(dom.byText("button", "Remove downloads and reload"));
	await dom.waitFor(() => dom.text().includes("could not be removed"));
	assert.match(dom.text(), /QuotaExceededError/);
	assert.match(
		report(),
		/QuotaExceededError\n\nAt startup: UnknownError: Internal error/,
	);
	assertHoldsNoMail();
});
