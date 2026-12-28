import assert from "node:assert/strict";
import { test } from "node:test";
import { locks } from "node:worker_threads";
import { indexedDB } from "fake-indexeddb";
import { createElement } from "react";
import { finishSignOut, isSigningOut, signOut } from "../lib/session";
import { createDomHarness } from "../test-support/dom";
import { mockFetch } from "../test-support/http";
import { signOutBetterAuth } from "./better-auth-config";
import { SigningOut } from "./SigningOut";

const SIGN_OUT = "/api/auth/sign-out";

test("a sign-out is repeated until the server confirms it, and not after that", async (t) => {
	Object.defineProperty(navigator, "locks", { value: locks });
	Object.assign(globalThis, {
		indexedDB,
		caches: { keys: async () => [] },
		localStorage: window.localStorage,
		sessionStorage: window.sessionStorage,
	});
	let answer = (): Response => {
		throw new TypeError("Failed to fetch");
	};
	const http = mockFetch(() => answer());
	const dom = createDomHarness();
	t.after(() => {
		dom.close();
		http.restore();
	});
	const asked = () => http.to(SIGN_OUT).length;
	const comeOnline = () => dom.dispatch(window, new Event("online"));

	await signOut(signOutBetterAuth);
	assert.equal(isSigningOut(), true);

	dom.render(
		createElement(SigningOut, { end: () => finishSignOut(signOutBetterAuth) }),
	);
	await dom.waitFor(() => dom.text().includes("You signed out"));
	assert.equal(asked(), 2);

	answer = () => new Response("", { status: 503 });
	comeOnline();
	await dom.waitFor(() => asked() === 3);
	await dom.flush();
	assert.equal(isSigningOut(), true);

	answer = () => Response.json({ success: true });
	comeOnline();
	await dom.waitFor(() => !isSigningOut());

	comeOnline();
	await dom.flush();
	assert.equal(asked(), 4);
});
