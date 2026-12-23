/**
 * The app's own router in jsdom, as a browser runs it: it draws what a
 * navigation leads to.
 *
 * The hook below only reaches imports made after it. A test that imports this
 * must import whatever else loads the router with `await import`.
 */

import { register } from "node:module";

register("../../test-support/router-browser-loader.mjs", import.meta.url);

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

export const { createBrowserHistory, createMemoryHistory, RouterProvider } =
	await import("@tanstack/react-router");
export const { createAppRouter } = await import("../router");
export const { createDomHarness } = await import("./dom");
