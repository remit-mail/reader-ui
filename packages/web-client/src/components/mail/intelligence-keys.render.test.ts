/**
 * `i` and `b` open the intelligence panel for the open message, on desktop and
 * on a phone, in a folder and in the unified inbox, and `i` puts it away again
 * although the panel holds the keyboard.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	createAppRouter,
	createDomHarness,
	createMemoryHistory,
	RouterProvider,
} from "../../test-support/browser-app";
import type { DomHarness, DomOptions } from "../../test-support/dom";
import {
	makeAccount,
	makeConfig,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../../test-support/fixtures";
import { type HttpMock, mockFetch } from "../../test-support/http";
import {
	describedMessage,
	intelligenceDrawer,
	MESSAGE_ID,
	settle,
	THREAD_ID,
} from "../../test-support/intelligence-surface";

const MAILBOX_ID = "mailbox-1";

const account = makeAccount({ accountId: "acc-1", lastSyncAt: Date.now() });
const row = makeThreadMessage({
	messageId: MESSAGE_ID,
	threadId: THREAD_ID,
	mailboxId: MAILBOX_ID,
	subject: "Your parcel could not be delivered",
	fromName: "Northwind Parcels",
	fromEmail: "delivery.notice@gmail.example",
	isRead: true,
});

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

const mountMessage = async (list: string, options: DomOptions) => {
	http = mockFetch(({ path }) => {
		if (path === "/config") return makeConfig([account]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar")
			return makeSidebar([
				makeMailbox({
					mailboxId: MAILBOX_ID,
					accountId: account.accountId,
					fullPath: "INBOX",
				}),
			]);
		if (path.endsWith(`/threads/${THREAD_ID}/messages`))
			return { items: [row] };
		if (path.includes("/messages/")) return describedMessage;
		if (path.includes("/threads")) return { items: [row] };
		return { items: [] };
	});

	const mounted = createDomHarness(options);
	harness = mounted;
	const router = createAppRouter(
		mounted.queryClient,
		noopTelemetry,
		createMemoryHistory({
			initialEntries: [`/mail/${list}/${THREAD_ID}/${MESSAGE_ID}`],
		}),
	);
	await router.load();
	mounted.renderApp(createElement(RouterProvider, { router }));
	await mounted.waitFor(
		() => mounted.text().includes("This message has no body content."),
		"the open message",
		10_000,
	);
	return { mounted, router };
};

/** Sent from where the focus is: a field in the panel would keep the letter. */
const press = async (mounted: DomHarness, key: string): Promise<void> => {
	mounted.dispatch(
		mounted.window.document.activeElement ?? mounted.window,
		new mounted.window.KeyboardEvent("keydown", { key, bubbles: true }),
	);
	await settle(mounted);
};

describe("the intelligence keys", () => {
	const desktop: DomOptions = { viewportWidth: 1400 };
	const phone: DomOptions = {
		viewportWidth: 420,
		pointer: "coarse",
		orientation: "portrait",
	};
	for (const [where, list, options] of [
		["in a folder on desktop", MAILBOX_ID, desktop],
		["in a folder on a phone", MAILBOX_ID, phone],
		["in the unified inbox on desktop", "inbox", desktop],
		["in the unified inbox on a phone", "inbox", phone],
	] as const) {
		it(`${where}, i opens the panel in the address and a second i closes it`, async () => {
			const { mounted, router } = await mountMessage(list, options);

			await press(mounted, "i");
			const panel = intelligenceDrawer(mounted);
			assert.ok(panel, "pressing i opened nothing");
			assert.ok(
				panel.contains(mounted.window.document.activeElement),
				"the panel did not take the focus",
			);
			assert.equal(router.state.location.hash, "intelligence");

			await press(mounted, "i");
			assert.ok(!intelligenceDrawer(mounted), "a second i left it open");
			assert.equal(router.state.location.hash, "");
		});

		it(`${where}, b reaches block sender in the same panel`, async () => {
			const { mounted } = await mountMessage(list, options);

			await press(mounted, "b");
			assert.ok(intelligenceDrawer(mounted), "pressing b opened nothing");
		});
	}
});
