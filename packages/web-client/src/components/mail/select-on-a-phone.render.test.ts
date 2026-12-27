/** On a phone, Back leaves ticking and stays on the list. */

import { test } from "node:test";
import { act, createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	createAppRouter,
	createBrowserHistory,
	createDomHarness,
	RouterProvider,
} from "../../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../../test-support/fixtures";
import { mockFetch } from "../../test-support/http";

const inbox = "/mail/inbox";
const before = "/settings/appearance";

test("Back leaves ticking in the unified inbox, also with nothing ticked", async (t) => {
	const http = mockFetch(({ path }) => {
		if (path === "/config")
			return makeConfig([
				makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() }),
			]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({ mailboxId: "mbx-inbox", fullPath: "INBOX" }),
			]);
		if (path.endsWith("/threads"))
			return {
				items: [
					makeThreadMessage({
						messageId: "msg-1",
						threadId: "thread-1",
						mailboxId: "mbx-inbox",
					}),
				],
			};
		return { items: [] };
	});
	window.history.replaceState(null, "", before);
	const history = createBrowserHistory();
	const dom = createDomHarness({ viewportWidth: 390, pointer: "coarse" });
	t.after(() => {
		dom.close();
		history.destroy();
		http.restore();
	});
	const router = createAppRouter(dom.queryClient, noopTelemetry, history);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	await act(() => router.navigate({ href: inbox }));

	const select = () =>
		[...document.querySelectorAll<HTMLButtonElement>("button:enabled")].find(
			({ textContent }) => textContent === "Select",
		);
	const cancel = () =>
		document.querySelector('[aria-label="Cancel selection"]');
	await dom.waitFor(() => select() !== undefined, "Select", 10_000);

	dom.click(select() as Element);
	await dom.waitFor(() => cancel() !== null, "ticking to start");
	act(() => window.history.back());
	await dom.waitFor(() => cancel() === null, "ticking to end");
	await dom.waitFor(
		() => window.location.pathname === inbox,
		"the address of the inbox to come back",
	);

	act(() => window.history.back());
	await dom.waitFor(
		() => window.location.pathname === before,
		"the page before the inbox",
	);
});
