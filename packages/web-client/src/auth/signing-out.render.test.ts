import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { finishSignOut, isSigningOut } from "../lib/session";
import { createDomHarness } from "../test-support/dom";
import { mockFetch } from "../test-support/http";
import { signOutBetterAuth } from "./better-auth-config";
import { SigningOut } from "./SigningOut";

const SIGN_OUT = "/api/auth/sign-out";

test("a sign-out is repeated until the server confirms it, and not after that", async (t) => {
	Object.assign(globalThis, { localStorage: window.localStorage });
	localStorage.setItem("remit:signing-out", "true");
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

	dom.render(
		createElement(SigningOut, { end: () => finishSignOut(signOutBetterAuth) }),
	);
	await dom.waitFor(() => dom.text().includes("You signed out"));
	assert.equal(asked(), 1);

	answer = () => new Response("", { status: 503 });
	comeOnline();
	await dom.waitFor(() => asked() === 2);
	await dom.flush();
	assert.equal(isSigningOut(), true);

	answer = () => Response.json({ success: true });
	comeOnline();
	await dom.waitFor(() => !isSigningOut());

	comeOnline();
	await dom.flush();
	assert.equal(asked(), 3);
});
