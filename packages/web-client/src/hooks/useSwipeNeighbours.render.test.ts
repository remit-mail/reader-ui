import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { onlineManager, type QueryClient } from "@tanstack/react-query";
import { act, createElement } from "react";
import { STARRED } from "../lib/collection-criteria";
import { createShellQueryClient } from "../shell/query-client";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { makeThreadMessage } from "../test-support/fixtures";
import { type HttpMock, httpError, mockFetch } from "../test-support/http";
import { collectionThreadsOptions } from "./useCollectionThreads";
import { useSwipeNeighbours } from "./useSwipeNeighbours";
import { useThreadListing } from "./useThreadListing";

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

const row = (messageId: string, threadId = `thread-${messageId}`) =>
	makeThreadMessage({ messageId, threadId, subject: messageId });

type Open = RemitImapThreadMessageResponse | undefined;
/** The rows of a page, or undefined for one that fails. */
type Page = RemitImapThreadMessageResponse[] | undefined;

describe("the mail either side of the open one", () => {
	const mount = () => {
		const opened: unknown[] = [];
		let shown: ReturnType<typeof useSwipeNeighbours> | undefined;
		harness = createDomHarness();
		http = mockFetch(() => ({ items: [], bodyParts: [] }));

		const Probe = ({
			rows,
			open,
		}: {
			rows: RemitImapThreadMessageResponse[];
			open: Open;
		}) => {
			shown = useSwipeNeighbours(
				{
					rows,
					pageCount: 1,
					hasMore: false,
					isLoadingMore: false,
					loadMoreFailed: false,
					onLoadMore: () => undefined,
					onOpenThread: (...args) => opened.push(args),
				},
				open,
			);
			return null;
		};
		const show = (rows: RemitImapThreadMessageResponse[], open: Open) => {
			harness?.renderApp(createElement(Probe, { rows, open }));
			assert.ok(shown);
			return shown;
		};
		return { show, opened };
	};

	it("is another conversation, opened in place of this one", () => {
		const [a, b, b2, c] = [row("a"), row("b"), row("b2", "thread-b"), row("c")];
		const { show, opened } = mount();
		const { next, previous, returnTo } = show([a, b, b2, c], b);

		assert.equal(next?.subject, "c");
		assert.equal(previous?.subject, "a");
		assert.equal(returnTo.current, "b");
		next?.onOpen();
		assert.deepEqual(opened, [
			[{ threadId: "thread-c", messageId: "c" }, { replace: true }],
		]);
	});

	it("stays the same when reading takes the open mail out of the list", () => {
		const [a, b, c] = [row("a"), row("b"), row("c")];
		const { show } = mount();
		show([a, b, c], b);
		const { next, previous, returnTo } = show([a, c], b);

		assert.equal(next?.subject, "c");
		assert.equal(previous?.subject, "a");
		assert.equal(returnTo.current, "c");
	});

	it("is unknown for a mail the list never held", () => {
		const { next, previous } = mount().show([row("a")], row("z"));
		assert.deepEqual([next, previous], [undefined, undefined]);
	});
});

describe("the mail after the last loaded one", () => {
	const last = row("last");
	const OFFLINE = "More mail loads when you're online";
	let past: (string | undefined)[] = [];

	/** A listing that hides every row but `last` and `found`. */
	const Probe = () => {
		const { threads, isError, ...listing } = useThreadListing(
			collectionThreadsOptions(STARRED),
		);
		const { next, pastLast } = useSwipeNeighbours(
			{
				rows: threads.filter((thread) => thread.subject !== "hidden"),
				pageCount: listing.pageCount,
				hasMore: listing.hasNextPage,
				isLoadingMore: listing.isFetchingNextPage,
				loadMoreFailed: listing.isFetchNextPageError,
				onLoadMore: listing.fetchNextPage,
				onOpenThread: () => undefined,
			},
			last,
		);
		past.push(pastLast);
		return createElement(
			"p",
			null,
			[threads.length, isError, next?.subject, pastLast].join(" | "),
		);
	};

	const mount = (first: RemitImapThreadMessageResponse[], ...pages: Page[]) =>
		mountWith(undefined, first, ...pages);

	const mountWith = (
		queryClient: QueryClient | undefined,
		first: RemitImapThreadMessageResponse[],
		...pages: Page[]
	) => {
		past = [];
		harness = createDomHarness({ queryClient });
		http = mockFetch(({ path, url }) => {
			if (!path.endsWith("/threads")) return { items: [], bodyParts: [] };
			const page = Number(
				new URL(url, "http://localhost").searchParams.get("continuationToken"),
			);
			if (page > 0 && !onlineManager.isOnline())
				throw new TypeError("Failed to fetch");
			const items = [first, ...pages][page];
			if (!items) return httpError(500);
			return {
				items,
				continuationToken: page < pages.length ? `${page + 1}` : undefined,
			};
		});
		harness.renderApp(createElement(Probe));
		return harness;
	};

	const hidden = [{ ...row("spam"), subject: "hidden" }];

	it("is found past a page that brings no row the list shows", async () => {
		const dom = mount([last], hidden, [row("found")]);
		await dom.waitFor(() => dom.text() === "3 | false | found | ", "found");
	});

	it("is found past more messages of the open conversation", async () => {
		const own = ["1", "2", "3", "4", "5", "6"].map((id) =>
			row(id, "thread-last"),
		);
		const dom = mount([last, ...own], [row("found")]);
		await dom.waitFor(() => dom.text() === "8 | false | found | ", "found");
	});

	it("is left to the list after three pages without one", async () => {
		const dom = mount([last], hidden, hidden, hidden, hidden, [row("found")]);
		await dom.waitFor(
			() => dom.text() === "4 | false |  | Go back to the list for more mail",
			"the third page",
		);
	});

	it("waits for the network without saying that it loads", async (t) => {
		t.after(() => onlineManager.setOnline(true));
		const dom = mount([last], [row("found")]);
		onlineManager.setOnline(false);
		await dom.waitFor(() => dom.text().startsWith("1 | false"), "page one");
		assert.equal(dom.text(), `1 | false |  | ${OFFLINE}`);

		act(() => onlineManager.setOnline(true));
		await dom.waitFor(() => dom.text() === "2 | false | found | ", "found");
	});

	it("says the same where the offline app asks for the page anyway", async (t) => {
		t.after(() => onlineManager.setOnline(true));
		const dom = mountWith(createShellQueryClient(true), [last], [row("found")]);
		onlineManager.setOnline(false);
		await dom.waitFor(() => http?.to("/threads").length === 2, "page two");
		await dom.flush();
		assert.deepEqual(new Set(past), new Set([undefined, OFFLINE]));

		act(() => onlineManager.setOnline(true));
		await dom.waitFor(() => dom.text() === "2 | false | found | ", "found");
	});

	it("keeps the loaded rows when the next page fails", async () => {
		const dom = mount([last], undefined);
		await dom.waitFor(
			() => dom.text() === "1 | false |  | Couldn't load more mail",
			"the failed page",
		);
	});
});
