import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapThreadMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement } from "react";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { makeThreadMessage } from "../test-support/fixtures";
import { useSwipeNeighbours } from "./useSwipeNeighbours";

let harness: DomHarness | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
});

const row = (messageId: string, threadId = `thread-${messageId}`) =>
	makeThreadMessage({ messageId, threadId, subject: messageId });

const mount = (hasMore = false) => {
	const opened: unknown[] = [];
	let pagesAsked = 0;
	const onLoadMore = () => {
		pagesAsked += 1;
	};
	let shown: ReturnType<typeof useSwipeNeighbours> | undefined;
	const dom = createDomHarness();
	harness = dom;
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false, enabled: false } },
	});
	queryClient.prefetchQuery = async () => undefined;

	const Probe = ({
		rows,
		open,
	}: {
		rows: RemitImapThreadMessageResponse[];
		open: RemitImapThreadMessageResponse | undefined;
	}) => {
		shown = useSwipeNeighbours(
			{
				rows,
				hasMore,
				onLoadMore,
				onOpenThread: (...args) => opened.push(args),
			},
			open,
		);
		return null;
	};

	return {
		opened,
		pagesAsked: () => pagesAsked,
		show: (
			rows: RemitImapThreadMessageResponse[],
			open: RemitImapThreadMessageResponse | undefined,
		) => {
			dom.render(
				createElement(
					QueryClientProvider,
					{ client: queryClient },
					createElement(Probe, { rows, open }),
				),
			);
			assert.ok(shown);
			return shown;
		},
	};
};

describe("the mail either side of the open one", () => {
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

	it("asks for the next page before the last loaded mail, once per page", () => {
		const rows = Array.from({ length: 12 }, (_, at) => row(`m${at}`));
		const { show, pagesAsked } = mount(true);
		show(rows, rows[2]);
		assert.equal(pagesAsked(), 0);
		show(rows, rows[8]);
		show(rows, rows[9]);
		assert.equal(pagesAsked(), 1);
	});
});
