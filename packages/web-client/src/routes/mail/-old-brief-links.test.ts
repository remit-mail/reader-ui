import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { stringifySearch } from "../../lib/search-params";
import { routeTree } from "../../routeTree.gen";

// The router reads `self` at construction; the shared globals stop at `window`.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const sentTo = async (href: string): Promise<string | null | undefined> => {
	const router = createRouter({
		routeTree,
		stringifySearch,
		history: createMemoryHistory({ initialEntries: [href] }),
		context: { queryClient: { prefetchQuery: async () => {} } } as never,
	});
	await router.load();
	return router.state.redirect?.headers.get("Location");
};

describe("an old link to the daily brief", () => {
	for (const [link, address] of [
		["/mail/brief", "/mail/inbox"],
		["/mail/brief?q=invoice", "/mail/inbox?q=invoice"],
		["/mail/brief/thread-1/msg-1", "/mail/inbox/thread-1/msg-1"],
		["/mail/brief/thread-1/msg-1/reply", "/mail/inbox/thread-1/msg-1/reply"],
		["/mail/brief/compose/draft-1#nav", "/mail/inbox/compose/draft-1#nav"],
	]) {
		it(`opens ${link} at ${address}`, async () => {
			assert.equal(await sentTo(link), address);
		});
	}
});
