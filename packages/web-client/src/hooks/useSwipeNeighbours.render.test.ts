import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { createElement } from "react";
import { STARRED } from "../lib/collection-criteria";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { makeThreadMessage } from "../test-support/fixtures";
import { type HttpMock, httpError, mockFetch } from "../test-support/http";
import { useCollectionThreads } from "./useCollectionThreads";
import { useSwipeNeighbours } from "./useSwipeNeighbours";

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

	/** A listing that hides every row but `last` and `found`. */
	const Probe = () => {
		const { threads, isError, ...listing } = useCollectionThreads(STARRED);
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
		return createElement(
			"p",
			null,
			[threads.length, isError, next?.subject, pastLast].join(" | "),
		);
	};

	const mount = (secondPage: () => unknown) => {
		harness = createDomHarness();
		http = mockFetch(({ path, url }) => {
			if (!path.endsWith("/threads")) return { items: [], bodyParts: [] };
			const page = new URL(url, "http://localhost").searchParams.get(
				"continuationToken",
			);
			if (!page) return { items: [last], continuationToken: "2" };
			return page === "2" ? secondPage() : { items: [row("found")] };
		});
		harness.renderApp(createElement(Probe));
		return harness;
	};

	it("is found past a page that brings no row the list shows", async () => {
		const dom = mount(() => ({
			items: [{ ...row("spam"), subject: "hidden" }],
			continuationToken: "3",
		}));
		await dom.waitFor(() => dom.text() === "3 | false | found | ", "found");
	});

	it("keeps the loaded rows when the next page fails", async () => {
		const dom = mount(() => httpError(500));
		await dom.waitFor(
			() => dom.text() === "1 | false |  | Couldn't load more mail",
			"the failed page",
		);
	});
});
