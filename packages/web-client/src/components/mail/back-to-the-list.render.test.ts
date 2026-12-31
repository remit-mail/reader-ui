/**
 * On a phone an open email takes the place of the list. The stories under "Back to
 * the list" show that Back finds the list where it was. This is about lists that
 * changed since, and an email that isn't the one that was pressed.
 */

import "../../test-support/client-router";
import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	RouterProvider,
} from "@tanstack/react-router";
import { act, createElement } from "react";
import { putInOutboxList } from "../../hooks/useOutboxList";
import { noopTelemetry } from "../../lib/telemetry";
import { outboxMessage } from "../../mocks/story-frame/mail-world";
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

const ROW = 80;
const HEADER = 100;
const VIEW = 600;

const scrollerOf = (row: Element) =>
	row.closest<HTMLElement>(".overflow-y-auto");
const rowsIn = (page: ParentNode) =>
	[...page.querySelectorAll("button")].filter((button) =>
		/Programme \d/.test(button.textContent ?? ""),
	);

/** Every row is 80px high, below a header. jsdom lays nothing out itself. */
const topOf = (element: Element): number => {
	const scroller = scrollerOf(element);
	if (!scroller) return 0;
	if (element === scroller) return HEADER;
	const place = element.closest<HTMLElement>("[data-index]");
	const start = place
		? Number(/translateY\((.+)px\)/.exec(place.style.transform)?.[1])
		: ROW * rowsIn(scroller).findIndex((row) => element.contains(row));
	return HEADER + start - scroller.scrollTop;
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

const written = (index: number, status: "draft" | "queued") =>
	outboxMessage({
		id: `${index}`,
		accountId: "acc-1",
		to: "box-office@cinema.example",
		subject: `Programme ${index}`,
		body: "Two seats, please.",
		status,
		ago: index,
	});

let mails: RemitImapThreadMessageResponse[];
let outbox: ReturnType<typeof written>[];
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
		return makeSidebar([
			makeMailbox({ mailboxId: FOLDER, fullPath: "Projects" }),
			makeMailbox({ mailboxId: DRAFTS, fullPath: "Drafts" }),
		]);
	if (path.endsWith("/outbox"))
		return {
			items: outbox,
		};
	const inOutbox = /\/outbox\/(.+)/.exec(path)?.[1];
	if (inOutbox) return outbox.find((mail) => mail.outboxMessageId === inOutbox);
	const inThread = /\/threads\/(.+)\/messages/.exec(path)?.[1];
	if (inThread)
		return { items: [mail(Number(inThread.replace("thread-", "")))] };
	if (path.includes("/threads")) return { items: mails };
	return httpError(404);
};

const open = async (url: string): Promise<DomHarness> => {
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
};

beforeEach(() => {
	mails = range(0, 60).map(mail);
	outbox = [];
});

describe("back from an email on a phone", () => {
	for (const [list, url] of Object.entries(lists)) {
		it(`keeps the rows of ${list} in place when mail came and went`, async () => {
			const mounted = await open(url);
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
			const mounted = await open(url);
			await listed(mounted, 0);
			await openRow(mounted, 2);

			mails = [...range(60, 62), ...range(0, 60)].map(mail);
			await act(() => mounted.queryClient.invalidateQueries());
			await backTo(mounted, 60);

			assert.equal(heightOnScreen(60), HEADER);
		});

		it(`shows the email in ${list} that was swiped to, further on`, async () => {
			const mounted = await open(url);
			await listed(mounted, 0);
			await scrollDown(mounted, 1210);
			await openRow(mounted, 20);
			await act(() =>
				router.navigate({
					href: `${url}/thread-40/msg-40`,
					replace: true,
				}),
			);
			await backTo(mounted, 40);

			const top = heightOnScreen(40);
			assert.ok(top > HEADER && top < HEADER + VIEW, `it is at ${top}`);
		});
	}

	it("leaves the Outbox where somebody scrolled on to, as a mail is sent", async () => {
		outbox = range(0, 60).map((index) => written(index, "queued"));
		const mounted = await open("/mail/outbox");
		await listed(mounted, 0);
		await scrollDown(mounted, 1210);
		await openRow(mounted, 20);
		await backTo(mounted, 20);
		await scrollDown(mounted, 2010);

		outbox = outbox.slice(1);
		await act(() => mounted.queryClient.invalidateQueries());
		await mounted.waitFor(() => !rowOf(0), "the sent mail to go", 5_000);

		assert.equal(scrollerOf(rowOf(30) as Element)?.scrollTop, 2010);
	});

	it("keeps the rows of Drafts in place when the changed one went to the top", async () => {
		mails = [];
		outbox = range(0, 60).map((index) => written(index, "draft"));
		const mounted = await open(`/mail/${DRAFTS}`);
		await listed(mounted, 0);
		await scrollDown(mounted, 1200);
		const before = heightOnScreen(16);
		await openRow(mounted, 15);

		putInOutboxList(mounted.queryClient, written(15, "draft"));
		outbox = [written(15, "draft"), ...outbox.filter((_, at) => at !== 15)];
		await backTo(mounted, 16);

		assert.equal(heightOnScreen(16), before);
	});
});
