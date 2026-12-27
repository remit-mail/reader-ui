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
import { buildFilterListKey } from "../../hooks/useFilters";
import { configOptions } from "../../lib/config-options";
import { sidebarOptions } from "../../lib/sidebar";
import { noopTelemetry } from "../../lib/telemetry";
import {
	cancelThreadListQueries,
	threadListCacheKeys,
} from "../../lib/thread-list-cache";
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
const DRAFTS = "mbx-3";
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

const CLAIMS_EMPTY =
	/No (messages|matches|results|drafts|outbox|matching|mail accounts|filters|labels|folders)/;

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

	it("holds no mail of the folder before this one for a key to act on", async () => {
		const mounted = open(`/mail/${FOLDER}`, respond, {
			viewportWidth: DESKTOP,
		});
		await reads(mounted, SUBJECT);

		act(() => onlineManager.setOnline(false));
		const to: string = `/mail/${EMPTY_FOLDER}`;
		await act(() => router.navigate({ to }));
		await reads(mounted, "No connection");
		for (const key of ["j", "Enter"])
			mounted.dispatch(
				window,
				new window.KeyboardEvent("keydown", { key, bubbles: true }),
			);
		await mounted.flush();

		assert.equal(router.state.location.pathname, to);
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

describe("a list whose first request a change to the mail cancels", () => {
	for (const list of ["the unified inbox", "a folder", "Starred"] as const)
		it(`${list} does not say that it is empty`, async () => {
			const isList = ({ path }: HttpCall) => path.endsWith("/threads");
			const mounted = open(lists[list], (call) =>
				isList(call) ? new Promise(() => {}) : respond(call),
			);
			await mounted.waitFor(
				() =>
					http?.calls.some(isList) === true &&
					http.to("/sync/status").length > 0,
				"the list and the sync status to be asked for",
			);

			await act(() =>
				cancelThreadListQueries(
					mounted.queryClient,
					threadListCacheKeys([FOLDER]),
				),
			);
			await mounted.wait(50);

			assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);
		});
});

describe("an earlier email in a conversation", () => {
	const TEXTS: Record<string, string> = {
		newest: "The second plan is better.",
		earlier: "The first plan is attached.",
	};
	const conversation = (call: HttpCall): unknown => {
		const id = call.path.match(/\/messages\/([^/]+)/)?.[1];
		if (call.path.endsWith("/raw")) return { raw: `Subject: ${id} raw` };
		if (id && TEXTS[id])
			return {
				message: { messageId: id },
				envelope: { from: [], to: [] },
				bodyParts: [
					{
						bodyPartId: `part-${id}`,
						partPath: "1",
						mediaType: "TEXT",
						mediaSubtype: "PLAIN",
						contentUrl: `/content/${id}`,
						isMultipart: false,
						sizeOctets: 10,
					},
				],
				body: { state: "Ready", partPath: "1", content: TEXTS[id] },
			};
		if (call.path.endsWith("/threads/thread-1/messages"))
			return {
				items: Object.keys(TEXTS).map((messageId, index) =>
					makeThreadMessage({
						messageId,
						threadId: "thread-1",
						mailboxId: FOLDER,
						snippet: `Snippet of ${messageId}`,
						sentDate: 1_767_225_600_000 - index,
					}),
				),
			};
		return respond(call);
	};
	const openConversation = async (
		answer: (call: HttpCall) => unknown,
		keepsMail = false,
	) => {
		const mounted = open(`/mail/${FOLDER}/thread-1`, answer, {
			keepsMail,
			viewportWidth: DESKTOP,
		});
		await reads(mounted, "Snippet of earlier");
		await mounted.waitFor(
			() => mounted.html().includes(TEXTS.newest),
			"the newest email's text",
		);
		return mounted;
	};
	const openEarlier = (mounted: DomHarness) =>
		mounted.click(mounted.byText("p, span", "Snippet of earlier"));

	for (const keepsMail of [false, true])
		it(`says so in the place of its text, offline mail ${keepsMail ? "on" : "off"}`, async () => {
			const mounted = await openConversation(
				(call) => (onlineManager.isOnline() ? conversation(call) : lost()),
				keepsMail,
			);

			act(() => onlineManager.setOnline(false));
			openEarlier(mounted);
			await reads(mounted, "No connection");
			assert.doesNotMatch(mounted.text(), /no body content|Couldn't load/);
			assert.ok(mounted.html().includes(TEXTS.newest));

			act(() => onlineManager.setOnline(true));
			await mounted.waitFor(
				() => mounted.html().includes(TEXTS.earlier),
				"the earlier email's text",
			);
			assert.doesNotMatch(mounted.text(), /No connection/);
		});

	it("says so in the place of its raw view", async () => {
		const mounted = await openConversation(conversation);

		act(() => onlineManager.setOnline(false));
		mounted.click(mounted.byLabel("More actions"));
		mounted.click(mounted.byText("[role=menuitem]", "Show raw email"));
		await reads(mounted, "No connection");
		assert.doesNotMatch(mounted.text(), /No raw source available/);

		act(() => onlineManager.setOnline(true));
		await reads(mounted, "Subject: newest raw");
		assert.doesNotMatch(mounted.text(), /No connection/);
	});

	it("says what to do when the request is lost, as the list does", async () => {
		const mounted = await openConversation((call) =>
			call.path.endsWith("/messages/earlier") ? lost() : conversation(call),
		);

		openEarlier(mounted);
		await reads(mounted, "Check your internet connection and try again.");
		assert.doesNotMatch(mounted.text(), /Failed to fetch/);
	});
});

describe("a connection that is lost while the browser thinks there is one", () => {
	for (const [what, url, path] of [
		["the list", "/mail/inbox", "/threads"],
		["the account", "/mail/inbox", "/config"],
		["an email", `/mail/${FOLDER}/thread-1`, "/thread-1/messages"],
	])
		it(`says what to do when it took ${what}`, async () => {
			const mounted = open(url, (call) =>
				call.path.endsWith(path) ? lost() : respond(call),
			);

			await reads(mounted, "Check your internet connection and try again.");
			assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);
			assert.doesNotMatch(mounted.text(), /Failed to fetch/);
			assert.ok(mounted.byText("button", "Retry"));
		});
});

describe("Drafts and the Outbox", () => {
	const mail = (outboxMessageId: string, status: "draft" | "queued") => ({
		outboxMessageId,
		accountId: "acc-1",
		toAddresses: ["bob@example.com"],
		ccAddresses: [],
		bccAddresses: [],
		subject: `${SUBJECT}, ${outboxMessageId}`,
		status,
		updatedAt: 0,
	});
	const outbox = [mail("draft-1", "draft"), mail("queued-1", "queued")];
	const answer = (call: HttpCall): unknown => {
		if (call.path.endsWith("/outbox")) return { items: outbox };
		if (call.path.endsWith("/config"))
			return {
				accounts: [
					makeAccount({
						accountId: "acc-1",
						folderAppointments: [
							{ role: "Drafts", source: "Appointed", mailboxId: DRAFTS },
						],
					}),
				],
			};
		if (call.path.endsWith("/sidebar"))
			return makeSidebar([
				makeMailbox({ mailboxId: FOLDER, fullPath: "Projects" }),
				makeMailbox({ mailboxId: DRAFTS, fullPath: "Drafts" }),
			]);
		if (call.path.includes(DRAFTS)) return { items: [] };
		return respond(call);
	};
	const failing = (path: string) => {
		const state = { isDown: true };
		return {
			state,
			answer: (call: HttpCall) =>
				state.isDown && call.path.endsWith(path)
					? httpError(500)
					: answer(call),
		};
	};
	const go = (to: string) => act(() => router.navigate({ to }));

	it("Drafts says that there is no connection, and loads by itself", async () => {
		const mounted = open("/mail/inbox", (call) =>
			call.path.endsWith(`/mailboxes/${DRAFTS}/threads`)
				? {
						items: [
							makeThreadMessage({
								messageId: "msg-2",
								threadId: "thread-2",
								mailboxId: DRAFTS,
								subject: "Shed plans",
							}),
						],
					}
				: answer(call),
		);
		await reads(mounted, SUBJECT);
		// It is asked for after the rows, and says which folder is Drafts.
		await mounted.queryClient.fetchQuery(sidebarOptions());

		act(() => onlineManager.setOnline(false));
		await go(`/mail/${DRAFTS}`);
		await reads(mounted, "No connection");
		assert.match(mounted.text(), /Drafts/);
		assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);

		act(() => onlineManager.setOnline(true));
		await reads(mounted, "draft-1");
		// The outbox can be read before the connection goes. The folder's own mail
		// can't, so this is what ends the message.
		await reads(mounted, "Shed plans");
		assert.doesNotMatch(mounted.text(), /No connection/);
	});

	for (const [list, url] of [
		["the Outbox", "/mail/outbox"],
		["a search in the Outbox", "/mail/outbox?q=garden"],
	])
		it(`${list} says that there is no connection, and loads by itself`, async () => {
			onlineManager.setOnline(false);
			const mounted = open(url, answer);
			await reads(mounted, "No connection");
			assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);

			act(() => onlineManager.setOnline(true));
			await reads(mounted, "queued-1");
			assert.doesNotMatch(mounted.text(), /No connection/);
		});

	for (const [list, url, path] of [
		["Drafts", `/mail/${DRAFTS}`, `/mailboxes/${DRAFTS}/threads`],
		["Drafts", `/mail/${DRAFTS}`, "/outbox"],
		["the Outbox", "/mail/outbox", "/outbox"],
	])
		it(`${list} says that ${path} failed, and Retry asks again`, async () => {
			const { state, answer } = failing(path);
			const mounted = open(url, answer);

			await reads(mounted, "Couldn't load messages");
			await mounted.waitFor(
				() => /Drafts|Outbox/.test(mounted.text()),
				"the list's name",
			);
			assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);

			state.isDown = false;
			mounted.click(mounted.byText("button", "Retry"));
			await mounted.waitFor(
				() => !mounted.text().includes("Couldn't load messages"),
				"no failure",
			);
			await reads(mounted, SUBJECT);
		});

	it("one press of Retry asks for both kinds of drafts again", async () => {
		let isDown = true;
		const mounted = open(`/mail/${DRAFTS}`, (call) =>
			isDown && /outbox$|threads$/.test(call.path)
				? httpError(500)
				: answer(call),
		);
		await reads(mounted, "Drafts");
		await mounted.waitFor(
			() => mounted.queryAll("[aria-label='Loading messages']").length === 0,
			"both answers",
		);
		assert.match(mounted.text(), /Couldn't load messages/);

		isDown = false;
		mounted.click(mounted.byText("button", "Retry"));
		await reads(mounted, "draft-1");
		await mounted.waitFor(
			() => !mounted.text().includes("Couldn't load messages"),
			"no failure",
		);
	});

	it("Drafts is empty once both answers say so", async () => {
		const mounted = open(`/mail/${DRAFTS}`, (call) =>
			call.path.endsWith("/outbox") ? { items: [] } : answer(call),
		);
		await reads(mounted, "No drafts");
	});

	it("Drafts holds a draft from the outbox's second page", async () => {
		const mounted = open(`/mail/${DRAFTS}`, (call) => {
			if (!call.path.endsWith("/outbox")) return answer(call);
			return call.url.includes("continuationToken=next")
				? { items: [mail("draft-2", "draft")] }
				: { items: outbox, continuationToken: "next" };
		});
		await reads(mounted, "draft-1");
		await reads(mounted, "draft-2");
	});
});

describe("the accounts without a connection", () => {
	it("the desktop's sidebar does not say that there are none", async () => {
		onlineManager.setOnline(false);
		const mounted = open("/mail/inbox", whileOnline, {
			viewportWidth: DESKTOP,
		});
		await reads(mounted, "Starred");
		assert.match(
			mounted.byLabel("Mailboxes").textContent ?? "",
			/No connection/,
		);
		assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);

		act(() => onlineManager.setOnline(true));
		await reads(mounted, "alice@example.com");
		assert.doesNotMatch(mounted.text(), /No connection/);
	});

	const twoAccounts = (call: HttpCall): unknown =>
		call.path.endsWith("/config")
			? {
					accounts: [
						makeAccount({ accountId: "acc-1" }),
						makeAccount({ accountId: "acc-2", email: "work@example.com" }),
					],
				}
			: call.path.endsWith("/filters") || call.path.endsWith("/labels")
				? { items: [] }
				: respond(call);
	const saysItOnce = (mounted: DomHarness) => {
		assert.equal(mounted.text().match(/No connection/g)?.length, 1);
		assert.match(mounted.text(), /These settings load when you're online\./);
		assert.doesNotMatch(mounted.text(), /Mail loads/);
		assert.doesNotMatch(mounted.text(), CLAIMS_EMPTY);
		assert.equal(mounted.queryAll("[data-slot=skeleton]").length, 0);
	};

	for (const page of ["filters", "folders", "labels"])
		for (const keepsMail of [false, true]) {
			const offlineMail = `offline mail ${keepsMail ? "on" : "off"}`;
			const answer = (call: HttpCall) =>
				onlineManager.isOnline() ? twoAccounts(call) : lost();

			it(`Settings, ${page} says so and loads by itself, ${offlineMail}`, async () => {
				onlineManager.setOnline(false);
				const mounted = open(`/settings/${page}`, answer, { keepsMail });
				await reads(mounted, "No connection");
				saysItOnce(mounted);

				act(() => onlineManager.setOnline(true));
				await reads(mounted, "alice@example.com");
				await reads(mounted, "work@example.com");
				assert.doesNotMatch(mounted.text(), /No connection/);
			});

			it(`Settings, ${page} says so once when only the accounts are known, ${offlineMail}`, async () => {
				const mounted = open("/settings/appearance", answer, { keepsMail });
				await mounted.queryClient.fetchQuery(configOptions());
				mounted.queryClient.removeQueries({
					queryKey: sidebarOptions().queryKey,
				});

				act(() => onlineManager.setOnline(false));
				await act(() => router.navigate({ to: `/settings/${page}` as string }));
				await reads(mounted, "No connection");
				saysItOnce(mounted);
			});
		}

	it("Settings, filters keeps the account whose filters are known", async () => {
		const mounted = open("/settings/appearance", twoAccounts);
		await mounted.queryClient.fetchQuery(configOptions());
		mounted.queryClient.setQueryData(buildFilterListKey("acc-1"), {
			items: [],
		});

		act(() => onlineManager.setOnline(false));
		await act(() => router.navigate({ to: "/settings/filters" as string }));
		await reads(mounted, "No connection");
		assert.equal(mounted.text().match(/No connection/g)?.length, 1);
		assert.match(mounted.text(), /alice@example\.com/);
	});

	for (const keepsMail of [false, true])
		it(`Settings, accounts says so and loads by itself, offline mail ${keepsMail ? "on" : "off"}`, async () => {
			onlineManager.setOnline(false);
			const mounted = open("/settings/accounts", whileOnline, { keepsMail });
			await reads(mounted, "No connection");
			saysItOnce(mounted);

			act(() => onlineManager.setOnline(true));
			await reads(mounted, "alice@example.com");
			assert.doesNotMatch(mounted.text(), /No connection/);
		});

	for (const group of ["vip", "blocked"])
		it(`Settings, senders counts no ${group} senders before it has read them`, async () => {
			onlineManager.setOnline(false);
			const mounted = open(`/settings/senders?group=${group}`, (call) =>
				call.path.endsWith("/addresses/search")
					? { items: [] }
					: call.path.endsWith("/vip-suggestions")
						? { suggestions: [] }
						: respond(call),
			);
			await reads(mounted, "No connection");
			saysItOnce(mounted);
			assert.doesNotMatch(mounted.text(), /flagged senders|\b0\b/);

			act(() => onlineManager.setOnline(true));
			await reads(mounted, "0 of 0 flagged senders");
			assert.doesNotMatch(mounted.text(), /No connection/);
		});

	it("Settings, senders says so on Blocked after VIPs", async () => {
		onlineManager.setOnline(false);
		const mounted = open("/settings/senders", whileOnline);
		await reads(mounted, "No connection");

		const blocked = mounted.byText("button", "Blocked");
		mounted.click(blocked);
		await mounted.waitFor(
			() => blocked.matches("[aria-selected=true]"),
			"Blocked",
		);
		saysItOnce(mounted);
	});
});
