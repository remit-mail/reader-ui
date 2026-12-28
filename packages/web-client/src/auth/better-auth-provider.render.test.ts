import assert from "node:assert/strict";
import { test } from "node:test";
import { BroadcastChannel, locks } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { createElement } from "react";
import { installSession, sessionFetch } from "../lib/session";
import { createDomHarness } from "../test-support/dom";
import { mockFetch } from "../test-support/http";
import { betterAuthProvider } from "./better-auth-provider";

const GET_SESSION = "/api/auth/get-session";

test("the page asks for its session every hour, sends no token, and leaves when the session ended", async (t) => {
	t.mock.timers.enable({ apis: ["setInterval"] });
	Object.defineProperty(navigator, "locks", { value: locks });
	Object.assign(globalThis, {
		indexedDB,
		localStorage: window.localStorage,
		sessionStorage: window.sessionStorage,
		BroadcastChannel: class extends BroadcastChannel {
			constructor(name: string) {
				super(name);
				this.unref();
			}
		},
	});

	const signOut = t.mock.fn();
	installSession({
		getToken: betterAuthProvider.getToken,
		signOut,
		signInUrl: "/",
		stop: () => {},
	});
	let session: unknown = { session: { id: "s1" }, user: { id: "u1" } };
	const http = mockFetch(({ path }) =>
		path === GET_SESSION
			? new Response(JSON.stringify(session), {
					headers: { "Content-Type": "application/json" },
				})
			: {},
	);
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	const { Provider } = betterAuthProvider;
	dom.render(createElement(Provider, null, "the app"));
	await dom.waitFor(() => http.to(GET_SESSION).length === 1);
	await dom.flush();

	await sessionFetch("/api/config");
	assert.equal(http.to("/api/config")[0].headers.authorization, undefined);

	t.mock.timers.tick(60 * 60 * 1000);
	await dom.waitFor(() => http.to(GET_SESSION).length === 2);
	await dom.flush();
	assert.equal(signOut.mock.callCount(), 0);

	session = null;
	t.mock.timers.tick(60 * 60 * 1000);
	await dom.waitFor(() => signOut.mock.callCount() === 1);
});
