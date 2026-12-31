import { test } from "node:test";
import { BroadcastChannel, locks } from "node:worker_threads";
import { onlineManager } from "@tanstack/react-query";
import { indexedDB } from "fake-indexeddb";
import { act, createElement } from "react";
import { installSession } from "../lib/session";
import { createDomHarness } from "../test-support/dom";
import { mockFetch } from "../test-support/http";
import { betterAuthProvider } from "./better-auth-provider";

const GET_SESSION = "/api/auth/get-session";

test("coming back to the tab asks for the session, and one that ended signs the page out", async (t) => {
	Object.defineProperty(navigator, "locks", { value: locks });
	Object.defineProperty(document, "visibilityState", { value: "visible" });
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

	const signOut = t.mock.fn(async () => {});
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

	act(() => onlineManager.setOnline(false));
	act(() => onlineManager.setOnline(true));
	await dom.waitFor(
		() => http.to(GET_SESSION).length === 2,
		"the session once the server answers again",
	);
	await dom.flush();

	session = null;
	dom.dispatch(document, new Event("visibilitychange"));
	await dom.waitFor(() => signOut.mock.callCount() === 1);
});
