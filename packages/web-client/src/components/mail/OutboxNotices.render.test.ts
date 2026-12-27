import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { focusManager } from "@tanstack/react-query";
import {
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterProvider,
} from "@tanstack/react-router";
import { act, createElement } from "react";
import {
	mayHaveBeenSent,
	notSent,
	sent,
} from "../../mocks/story-frame/outbox-mails";
import { createShellQueryClient } from "../../shell/query-client";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, httpError, mockFetch } from "../../test-support/http";
import "../../lib/client";
import { OutboxNotices } from "./OutboxNotices";

// The router asks for them, and jsdom's window isn't the global here.
Object.assign(globalThis, { self: globalThis, scrollTo: () => {} });

type Mail = RemitImapOutboxMessageResponse;

const NOT_SENT = "Message not sent";
const MAY_HAVE_BEEN_SENT = "Message may have been sent";

let harness: DomHarness;
let http: HttpMock;
let router: ReturnType<typeof routerAt>;
let outbox: Mail[];
let isDown = false;

const PHONE = 390;

/** The addresses that say whether the Outbox is on the screen, and one that isn't it. */
const routerAt = (url: string) => {
	const rootRoute = createRootRoute({ component: OutboxNotices });
	const outboxRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: "/mail/outbox",
	});
	const mailRoute = createRoute({
		getParentRoute: () => outboxRoute,
		path: "draft/$outboxMessageId",
	});
	const settingsRoute = createRoute({
		getParentRoute: () => rootRoute,
		path: "/settings",
	});
	return createRouter({
		routeTree: rootRoute.addChildren([
			outboxRoute.addChildren([mailRoute]),
			settingsRoute,
		]),
		history: createMemoryHistory({ initialEntries: [url] }),
	});
};

const open = async (url: string) => {
	harness = createDomHarness({
		queryClient: createShellQueryClient(false),
		viewportWidth: PHONE,
	});
	router = routerAt(url);
	await act(() => router.load());
	harness.renderApp(createElement(RouterProvider, { router: router as never }));
	await tick(0);
};

/** Lets the clock run in steps, so every read in between gets its answer. */
const tick = async (ms: number) => {
	for (let left = ms; left >= 0; left -= 1_000) {
		await act(async () => mock.timers.tick(Math.min(left, 1_000)));
		for (let turn = 0; turn < 5; turn += 1) {
			await harness.flush();
			await act(async () => mock.timers.tick(0));
		}
	}
};

const reads = () => http.to("/outbox").length;
const shows = (title: string) => harness.text().includes(title);
const go = async (to: string) => {
	await act(() => router.navigate({ to }));
	await tick(0);
};

beforeEach(() => {
	mock.timers.enable({ apis: ["setTimeout", "setInterval"] });
	isDown = false;
	http = mockFetch(() => (isDown ? httpError(500, "Down") : { items: outbox }));
});

afterEach(() => {
	harness.close();
	http.restore();
	mock.timers.reset();
	focusManager.setFocused(undefined);
	localStorage.clear();
});

describe("a mail that wasn't sent", () => {
	it("is said when it fails after more than a minute", async () => {
		outbox = [sent];
		await open("/settings");
		await tick(70_000);
		assert.ok(!shows(NOT_SENT));
		outbox = [{ ...sent, status: "failed" }];
		await tick(5_000);
		assert.ok(shows(NOT_SENT));
	});

	it("is said when it failed while the app was closed, until it is closed", async () => {
		outbox = [notSent];
		await open("/settings");
		assert.ok(shows(NOT_SENT));
		assert.ok(!shows("Report an issue"));
		harness.click(harness.byLabel("Dismiss"));
		assert.ok(!shows(NOT_SENT));
		harness.close();

		await open("/settings");
		assert.ok(reads() > 1);
		assert.ok(!shows(NOT_SENT));
	});

	it("is said again when it is sent again and fails again", async () => {
		outbox = [notSent];
		await open("/settings");
		harness.click(harness.byLabel("Dismiss"));
		outbox = [{ ...notSent, updatedAt: notSent.updatedAt + 1 }];
		focusManager.setFocused(false);
		focusManager.setFocused(true);
		await tick(0);
		assert.ok(shows(NOT_SENT));
	});

	it("leaves the notice about one that may have been sent for later", async () => {
		outbox = [notSent, mayHaveBeenSent];
		await open("/settings");
		assert.ok(shows("1 more after this one"));
		harness.click(harness.byText("button", "Open message"));
		await tick(0);
		assert.equal(
			router.state.location.pathname,
			`/mail/outbox/draft/${notSent.outboxMessageId}`,
		);
		assert.ok(!shows(MAY_HAVE_BEEN_SENT));
		await go("/settings");
		assert.ok(shows(MAY_HAVE_BEEN_SENT));
		assert.ok(!shows(NOT_SENT));
	});

	it("is seen once the list was on the screen", async () => {
		outbox = [notSent, mayHaveBeenSent];
		await open("/mail/outbox");
		await go("/settings");
		assert.ok(!shows(NOT_SENT));
		assert.ok(!shows(MAY_HAVE_BEEN_SENT));
	});
});

describe("reading the Outbox", () => {
	it("stops when nothing is on its way", async () => {
		outbox = [notSent];
		await open("/settings");
		const before = reads();
		await tick(30_000);
		assert.equal(reads(), before);
	});

	it("waits while the tab is hidden", async () => {
		outbox = [sent];
		await open("/settings");
		focusManager.setFocused(false);
		const before = reads();
		await tick(30_000);
		assert.equal(reads(), before);
		focusManager.setFocused(true);
		await tick(0);
		assert.equal(reads(), before + 1);
	});

	it("tries again when the read after a change fails", async () => {
		outbox = [];
		await open("/settings");
		isDown = true;
		void harness.queryClient.invalidateQueries();
		await tick(0);
		assert.ok(!shows("Down"));
		isDown = false;
		outbox = [notSent];
		await tick(5_000);
		assert.ok(shows(NOT_SENT));
	});

	it("stops when the Outbox can't be read", async () => {
		outbox = [];
		await open("/settings");
		isDown = true;
		void harness.queryClient.invalidateQueries();
		await tick(20_000);
		const before = reads();
		await tick(60_000);
		assert.equal(reads(), before);
	});
});
