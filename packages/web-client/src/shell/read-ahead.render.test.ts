/**
 * The list and a mail are asked for before the part of the page that shows them
 * is drawn. Each is read once, also when it is drawn before the answer is here
 * (issue #347). Mounted by `mountApp`, because what stands around the app decides
 * how often its parts are mounted.
 */

import assert from "node:assert/strict";
import { test } from "node:test";
import { locks } from "node:worker_threads";
import { act } from "react";
import { noneAuthProvider } from "../auth/provider";
import { signOut } from "../lib/session";
import "../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";
import { mountApp } from ".";

test("a slow list and a slow mail are each read once", async (t) => {
	const list = Promise.withResolvers<void>();
	const mail = Promise.withResolvers<void>();
	const row = makeThreadMessage({ messageId: "mail-1", isRead: true });
	const http = mockFetch(async ({ path, url }) => {
		if (path === "/config")
			return makeConfig([
				makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() }),
			]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({ mailboxId: "mbx-inbox", fullPath: "INBOX" }),
			]);
		if (path === "/messages/mail-1") {
			await mail.promise;
			return { messageId: "mail-1", envelope: { from: [] }, bodyParts: [] };
		}
		if (path === "/threads" && !url.includes("results=false"))
			await list.promise;
		return { items: path.startsWith("/threads") ? [row] : [] };
	});
	const root = document.createElement("div");
	root.id = "root";
	document.body.append(root);
	window.history.replaceState(null, "", "/mail/inbox");
	Object.defineProperty(navigator, "locks", { value: locks });
	// Ends the app's own timers, which would keep this process open.
	t.after(() => signOut(() => {}));
	const shown = async (selector: string) => {
		for (;;) {
			const found = document.querySelector<HTMLElement>(selector);
			if (found) return found;
			await act(() => new Promise((resolve) => setTimeout(resolve, 5)));
		}
	};

	act(() => mountApp({ authProvider: noneAuthProvider }));
	await shown('[aria-label="Refresh unified inbox"]');
	list.resolve();
	const opener = await shown("[data-message-id=mail-1]");
	act(() => {
		opener.focus();
		opener.click();
	});
	await shown("article");
	mail.resolve();

	const reads = (path: string) =>
		http.to(path).filter(({ url }) => !url.includes("results=false")).length;
	assert.deepEqual(
		{ list: reads("/threads"), mail: reads("/messages/mail-1") },
		{ list: 1, mail: 1 },
	);
});
