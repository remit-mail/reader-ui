/**
 * A list that could not be read never says that it is empty. Driven through the
 * real app, once as a browser that keeps no mail, where a request waits for the
 * connection, and once as one that does, where it goes out and fails.
 */

import "../../test-support/client-router";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { onlineManager } from "@tanstack/react-query";
import {
	type AnyRouter,
	createMemoryHistory,
	RouterProvider,
} from "@tanstack/react-router";
import { act, createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import { createAppRouter } from "../../router";
import { createShellQueryClient } from "../../shell/query-client";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
} from "../../test-support/fixtures";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";

// jsdom lays nothing out, and a list without a height renders no rows.
Object.defineProperty(HTMLElement.prototype, "offsetHeight", { value: 600 });

const PHONE = 390;
const DESKTOP = 1440;
const FOLDER = "mbx-1";
const EMPTY_FOLDER = "mbx-2";
const SUBJECT = "Garden plans";

const lists = {
	"the unified inbox": "/mail/inbox",
	"a folder": `/mail/${FOLDER}`,
	Starred: "/mail/flagged",
	"a search": "/mail/inbox?q=garden",
	"a search in a folder": `/mail/${FOLDER}?q=garden`,
	"an email": `/mail/${FOLDER}/thread-1`,
};

let dom: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	dom?.close();
	dom = undefined;
	http?.restore();
	http = undefined;
	onlineManager.setOnline(true);
});

const lost = () => Promise.reject(new TypeError("Failed to fetch"));

const respond = ({ path }: HttpCall): unknown => {
	if (path.endsWith("/config"))
		return { accounts: [makeAccount({ accountId: "acc-1" })] };
	if (path.endsWith("/sidebar"))
		return makeSidebar([
			makeMailbox({ mailboxId: FOLDER, fullPath: "Projects" }),
			makeMailbox({ mailboxId: EMPTY_FOLDER, fullPath: "Receipts" }),
		]);
	if (path.includes(EMPTY_FOLDER)) return { items: [] };
	if (path.includes("/threads"))
		return {
			items: [
				makeThreadMessage({
					messageId: "msg-1",
					threadId: "thread-1",
					mailboxId: FOLDER,
					subject: SUBJECT,
				}),
			],
		};
	return httpError(404);
};

const whileOnline = (call: HttpCall) =>
	onlineManager.isOnline() ? respond(call) : lost();

let router: AnyRouter;
const open = (
	url: string,
	answer: (call: HttpCall) => unknown,
	{ keepsMail = false, viewportWidth = PHONE } = {},
): DomHarness => {
	http = mockFetch(answer);
	const queryClient = createShellQueryClient(keepsMail);
	const mounted = createDomHarness({ queryClient, viewportWidth });
	dom = mounted;
	router = createAppRouter(
		queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: [url] }),
	) as unknown as AnyRouter;
	mounted.renderApp(createElement(RouterProvider, { router }));
	return mounted;
};

const reads = (mounted: DomHarness, text: string) =>
	mounted.waitFor(() => mounted.text().includes(text), `"${text}"`, 5_000);

const CLAIMS_EMPTY = /No (messages|matches|results)/;

describe("without a connection", () => {
	for (const keepsMail of [false, true])
		for (const [list, url] of Object.entries(lists))
			it(`${list} says so and loads by itself, offline mail ${keepsMail ? "on" : "off"}`, async () => {
				onlineManager.setOnline(false);
				const mounted = open(url, whileOnline, { keepsMail });

				await reads(mounted, "No connection");
				assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);
				assert.doesNotMatch(mounted.text(), /Failed to fetch/);

				act(() => onlineManager.setOnline(true));
				await reads(mounted, SUBJECT);
				assert.doesNotMatch(mounted.text(), /No connection/);
			});

	it("does not take the empty folder before this one for this one", async () => {
		const mounted = open(`/mail/${EMPTY_FOLDER}`, respond);
		await reads(mounted, "No messages in Receipts");

		act(() => onlineManager.setOnline(false));
		const to: string = `/mail/${FOLDER}`;
		await act(() => router.navigate({ to }));

		await reads(mounted, "No connection");
		assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);
	});

	it("claims no answer for a search that starts over on a desktop", async () => {
		const mounted = open("/mail/inbox", respond, { viewportWidth: DESKTOP });
		await reads(mounted, SUBJECT);
		act(() => onlineManager.setOnline(false));
		const field = mounted.byLabel("Search mail");
		mounted.type(field, "garden");
		await reads(mounted, "No connection");

		mounted.type(field, "");
		await reads(mounted, SUBJECT);
		mounted.type(field, "gard");
		assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);
	});

	it("shows the mail that is kept on the device", async () => {
		onlineManager.setOnline(false);
		const mounted = open("/mail/inbox", respond, { keepsMail: true });

		await reads(mounted, SUBJECT);
		assert.doesNotMatch(mounted.text(), /No connection/);
	});

	it("keeps that mail on the screen while the account loads", async () => {
		onlineManager.setOnline(false);
		let asked = false;
		const mounted = open(
			"/mail/inbox",
			(call) => {
				if (!call.path.endsWith("/config")) return respond(call);
				asked = true;
				return new Promise(() => {});
			},
			{ keepsMail: true },
		);
		await reads(mounted, SUBJECT);

		act(() => onlineManager.setOnline(true));
		await mounted.waitFor(() => asked, "the account");
		assert.match(mounted.text(), new RegExp(SUBJECT));
	});
});

describe("a connection that is lost while the browser thinks there is one", () => {
	for (const [what, path] of [
		["the list", "/threads"],
		["the account", "/config"],
	])
		it(`says what to do when it took ${what}`, async () => {
			const mounted = open("/mail/inbox", (call) =>
				call.path.endsWith(path) ? lost() : respond(call),
			);

			await reads(mounted, "Check your internet connection and try again.");
			assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);
			assert.doesNotMatch(mounted.text(), /Failed to fetch/);
			assert.ok(mounted.byText("button", "Retry"));
		});
});
