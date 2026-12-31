/**
 * On a phone an open email takes the place of the list. Back shows the list where
 * it was. The stories under "Back to the list" do the same in a real browser.
 */

import "../../test-support/client-router";
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	RouterProvider,
} from "@tanstack/react-router";
import { act, createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import { outboxMessage } from "../../mocks/story-frame/mail-world";
import { createAppRouter } from "../../router";
import { createShellQueryClient } from "../../shell/query-client";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	makeAccount,
	makeLabel,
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

const ROW = 80;
const HEADER = 100;
const VIEW = 600;
/** The header of the search screen, which is lower than a list's. */
const SEARCH_HEADER = 40;

const scrollerOf = (row: Element) =>
	row.closest<HTMLElement>(".overflow-y-auto");
const rowsIn = (page: ParentNode) =>
	[...page.querySelectorAll("button")].filter((button) =>
		/Programme \d/.test(button.textContent ?? ""),
	);

/** Every row is 80px high, below a header. jsdom lays nothing out itself. */
const topOf = (element: Element): number => {
	const header = element.closest("article") ? SEARCH_HEADER : HEADER;
	const scroller = scrollerOf(element);
	if (!scroller) return 0;
	if (element === scroller) return header;
	const place = element.closest<HTMLElement>("[data-index]");
	const start = place
		? Number(/translateY\((.+)px\)/.exec(place.style.transform)?.[1])
		: ROW * rowsIn(scroller).findIndex((row) => element.contains(row));
	return header + start - scroller.scrollTop;
};

const heightOf = (element: Element) =>
	element.matches(".overflow-y-auto") ? VIEW : ROW;
const scrolled = new WeakMap<Element, number>();
Object.defineProperties(HTMLElement.prototype, {
	scrollTop: {
		get() {
			return scrolled.get(this) ?? 0;
		},
		// A browser tells about it afterwards.
		set(to: number) {
			if (to === this.scrollTop) return;
			scrolled.set(this, to);
			setTimeout(() => this.dispatchEvent(new Event("scroll")));
		},
	},
	offsetHeight: {
		get() {
			return heightOf(this);
		},
	},
	clientHeight: {
		get() {
			return heightOf(this);
		},
	},
	scrollHeight: { value: 100_000 },
	getBoundingClientRect: {
		value() {
			return { top: topOf(this), height: heightOf(this), left: 0, width: 390 };
		},
	},
	scrollTo: {
		value({ top }: ScrollToOptions) {
			this.scrollTop = top;
		},
	},
	scrollIntoView: {
		value() {
			const scroller = scrollerOf(this);
			if (scroller) scroller.scrollTop += topOf(this) - HEADER - VIEW / 2;
		},
	},
});

const FOLDER = "mbx-1";
const DRAFTS = "mbx-2";
const LABEL = "lbl-1";
const SENDER = "Harbour Cinema";

const mail = (index: number): RemitImapThreadMessageResponse =>
	makeThreadMessage({
		messageId: `msg-${index}`,
		threadId: `thread-${index}`,
		accountId: "acc-1",
		mailboxId: FOLDER,
		fromName: SENDER,
		fromEmail: "programme@cinema.example",
		subject: `Programme ${index}`,
	});

const range = (from: number, to: number) =>
	Array.from({ length: to - from }, (_, index) => from + index);

let mails: RemitImapThreadMessageResponse[];
let dom: DomHarness | undefined;
let http: HttpMock | undefined;
let router: AnyRouter;

afterEach(() => {
	dom?.close();
	dom = undefined;
	http?.restore();
	http = undefined;
});

const respond = ({ path }: HttpCall): unknown => {
	if (path.endsWith("/config"))
		return {
			accounts: [
				makeAccount({
					accountId: "acc-1",
					lastSyncAt: Date.now(),
					folderAppointments: [
						{ role: "Drafts", source: "Appointed", mailboxId: DRAFTS },
					],
				}),
			],
		};
	if (path.endsWith("/sidebar"))
		return makeSidebar(
			[
				makeMailbox({ mailboxId: FOLDER, fullPath: "Projects" }),
				makeMailbox({ mailboxId: DRAFTS, fullPath: "Drafts" }),
			],
			[makeLabel({ labelId: LABEL, name: "Harbour" })],
		);
	if (path.endsWith("/outbox"))
		return {
			items: mails.map((_, index) =>
				outboxMessage({
					id: `${index}`,
					accountId: "acc-1",
					to: "box-office@cinema.example",
					subject: `Programme ${index}`,
					body: "Two seats, please.",
					status: "queued",
					ago: index,
				}),
			),
		};
	const inThread = /\/threads\/(.+)\/messages/.exec(path)?.[1];
	if (inThread)
		return { items: [mail(Number(inThread.replace("thread-", "")))] };
	if (path.includes("/threads")) return { items: mails };
	return httpError(404);
};

const open = async (url: string): Promise<DomHarness> => {
	mails = range(0, 60).map(mail);
	http = mockFetch(respond);
	const queryClient = createShellQueryClient(false);
	dom = createDomHarness({
		queryClient,
		viewportWidth: 390,
		orientation: "portrait",
		pointer: "coarse",
	});
	router = createAppRouter(
		queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: [url] }),
	) as unknown as AnyRouter;
	dom.renderApp(createElement(RouterProvider, { router }));
	return dom;
};

const rowOf = (index: number) =>
	rowsIn(document).find((row) =>
		new RegExp(`Programme ${index}(?!\\d)`).test(row.textContent ?? ""),
	);
const listed = (mounted: DomHarness, index: number) =>
	mounted.waitFor(() => rowOf(index) !== undefined, `row ${index}`, 5_000);
const heightOnScreen = (index: number) => {
	const row = rowOf(index);
	assert.ok(row, `row ${index} is not drawn`);
	return row.getBoundingClientRect().top;
};

const scrollDown = async (mounted: DomHarness, to: number) => {
	const list = scrollerOf(rowsIn(document)[0]);
	assert.ok(list);
	list.scrollTop = to;
	await mounted.wait(20);
};

const openRow = async (mounted: DomHarness, index: number) => {
	mounted.click(rowOf(index) as Element);
	await mounted.waitFor(
		() => rowsIn(document).length === 0,
		"the email to take the list's place",
		5_000,
	);
};

const backTo = async (mounted: DomHarness, index: number) => {
	act(() => router.history.back());
	await listed(mounted, index);
	await mounted.wait(20);
};

const lists = {
	"a folder": `/mail/${FOLDER}`,
	"the unified inbox": "/mail/inbox",
	Starred: "/mail/flagged",
	"a label": `/mail/label/${LABEL}`,
	"a search in a folder": `/mail/${FOLDER}?q=programme`,
	"a search in every folder": "/mail/inbox?q=programme",
	Drafts: `/mail/${DRAFTS}`,
	"the Outbox": "/mail/outbox",
};

describe("back from an email on a phone", () => {
	for (const [list, url] of Object.entries(lists))
		it(`shows ${list} where it was`, async () => {
			const mounted = await open(url);
			await listed(mounted, 0);
			await scrollDown(mounted, 1210);
			const before = heightOnScreen(20);
			assert.ok(before > HEADER && before < HEADER + VIEW);

			await openRow(mounted, 20);
			const address = router.state.location.href;
			await backTo(mounted, 20);

			assert.equal(heightOnScreen(20), before);
			assert.equal(router.state.location.href, url);
			assert.doesNotMatch(address, /1210|scroll|place/);
		});

	for (const list of ["a folder", "the unified inbox"] as const) {
		it(`keeps the rows of ${list} in place when mail came and went`, async () => {
			const mounted = await open(lists[list]);
			await listed(mounted, 0);
			await scrollDown(mounted, 1210);
			const before = heightOnScreen(20);
			const inView = rowsIn(document).find((row) => topOf(row) > HEADER - ROW);
			const first = /Programme \d+/.exec(inView?.textContent ?? "")?.[0];
			await openRow(mounted, 20);

			// Seven new ones, and the first row in view is no longer there.
			mails = [...range(60, 67), ...range(0, 60)]
				.map(mail)
				.filter(({ subject }) => subject !== first);
			await act(() => mounted.queryClient.invalidateQueries());
			await backTo(mounted, 20);

			assert.equal(heightOnScreen(20), before);
		});

		it(`shows new mail in ${list} that was at its top`, async () => {
			const mounted = await open(lists[list]);
			await listed(mounted, 0);
			await openRow(mounted, 2);

			mails = [...range(60, 62), ...range(0, 60)].map(mail);
			await act(() => mounted.queryClient.invalidateQueries());
			await backTo(mounted, 60);

			assert.equal(heightOnScreen(60), HEADER);
		});

		it(`shows the email in ${list} that was swiped to, further on`, async () => {
			const mounted = await open(lists[list]);
			await listed(mounted, 0);
			await scrollDown(mounted, 1210);
			await openRow(mounted, 20);
			await act(() =>
				router.navigate({
					href: `${lists[list]}/thread-40/msg-40`,
					replace: true,
				}),
			);
			await backTo(mounted, 40);

			const top = heightOnScreen(40);
			assert.ok(top > HEADER && top < HEADER + VIEW, `it is at ${top}`);
		});

		it(`shows the email in ${list} that was opened by its link`, async () => {
			const mounted = await open(`${lists[list]}/thread-40/msg-40`);
			await mounted.waitFor(
				() => mounted.query('[aria-label="Back to messages"]') !== null,
				"the email",
				5_000,
			);
			mounted.click(mounted.byLabel("Back to messages"));
			await listed(mounted, 40);

			const top = heightOnScreen(40);
			assert.ok(top > HEADER && top < HEADER + VIEW, `it is at ${top}`);
		});

		it(`has the result at the same height in ${list} after the search screen`, async () => {
			const mounted = await open(lists[list]);
			await listed(mounted, 0);
			mounted.click(mounted.byText("button", "Search"));
			mounted.type(mounted.byLabel("Search mail"), "programme");
			await mounted.waitFor(
				() => /Show \d+ more/.test(mounted.text()),
				"the results",
				5_000,
			);
			mounted.click(mounted.byText("button", "more"));
			await scrollDown(mounted, 1210);
			const before = heightOnScreen(20);
			await openRow(mounted, 20);
			await backTo(mounted, 20);

			assert.equal(heightOnScreen(20), before);
		});
	}
});
