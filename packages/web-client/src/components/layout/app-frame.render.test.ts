/** A resize or a turned tablet swaps the frame around a page, never the page. */

import assert from "node:assert/strict";
import { register } from "node:module";
import { test } from "node:test";
import { act, createElement } from "react";
import {
	DEFAULT_VIEWPORT,
	setViewport,
} from "../../../test-support/dom-env.mjs";
import { noopTelemetry } from "../../lib/telemetry";
import {
	makeAccount,
	makeConfig,
	makeSidebar,
	makeUserSettings,
} from "../../test-support/fixtures";
import { mockFetch } from "../../test-support/http";

// The hook only reaches imports made after it, so whatever imports the router
// is imported below.
register("../../../test-support/router-browser-loader.mjs", import.meta.url);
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
const { createAppRouter } = await import("../../router");
const { createDomHarness } = await import("../../test-support/dom");

test("an event being written survives crossing the desktop width", async (t) => {
	const http = mockFetch(({ path }) => {
		if (path === "/config")
			return makeConfig([
				makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() }),
			]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		return { items: [] };
	});
	const dom = createDomHarness({ viewportWidth: 1400 });
	t.after(() => {
		dom.close();
		http.restore();
	});
	const router = createAppRouter(
		dom.queryClient,
		noopTelemetry,
		createMemoryHistory({
			initialEntries: ["/calendar/week/2026-06-10/new"],
		}),
	);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	const title = () => dom.query<HTMLInputElement>('input[aria-label="Title"]');
	await dom.waitFor(() => title() !== null, "the event editor", 10_000);
	dom.type(dom.byLabel("Title"), "Roadmap review");

	for (const width of [900, 1400]) {
		act(() => setViewport({ ...DEFAULT_VIEWPORT, width }));
		await dom.flush();
		assert.equal(
			dom.query('aside[aria-label="Sidebar"]') !== null,
			width === 1400,
		);
		assert.equal(title()?.value, "Roadmap review", `at ${width}px`);
	}
});
