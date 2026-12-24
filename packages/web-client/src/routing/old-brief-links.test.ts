import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { QueryClient } from "@tanstack/react-query";
import {
	createAppRouter,
	createMemoryHistory,
} from "../test-support/browser-app";
import { mockFetch } from "../test-support/http";

const { noopTelemetry } = await import("../lib/telemetry");

mockFetch(() => ({ items: [] }));

const sentTo = async (href: string): Promise<string> => {
	const router = createAppRouter(
		new QueryClient(),
		noopTelemetry,
		createMemoryHistory({ initialEntries: [href] }),
	);
	await router.load();
	return router.history.location.href;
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
