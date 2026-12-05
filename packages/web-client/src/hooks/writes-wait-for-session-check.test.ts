import assert from "node:assert/strict";
import { test } from "node:test";
import { act, createElement } from "react";
import { ErrorBannerProvider } from "../components/ui/ErrorBannerProvider";
import { MailFreshnessProvider } from "../lib/mail-freshness";
import { checkSession, offerOffline } from "../lib/offline-runtime";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { makeAccount, makeThreadMessage } from "../test-support/fixtures";
import { mockFetch } from "../test-support/http";
import { useMarkAsRead } from "./useMarkAsRead";
import { useSaveDraft } from "./useSaveDraft";
import "../lib/client";

const Reader = ({ messageId }: { messageId: string }) => {
	useMarkAsRead({
		messages: [makeThreadMessage({ messageId })],
		expandedIds: new Set([`tm-${messageId}`]),
		threadId: "thread-1",
		mailboxId: "mbx-inbox",
	});
	return null;
};

let save!: ReturnType<typeof useSaveDraft>["saveDraft"];
const Writer = () => {
	save = useSaveDraft({ onDraftCreated: () => undefined }).saveDraft;
	return null;
};

const mount = (element: ReturnType<typeof createElement>): DomHarness => {
	const dom = createDomHarness();
	dom.renderApp(createElement(ErrorBannerProvider, null, element));
	return dom;
};

test("unattended writes in a document without the runtime wait for the first session check, and a failed check releases them", async () => {
	offerOffline({ sessionUrl: "/api/session", reauthenticate: () => {} });
	let answerSession!: () => void;
	const sessionAnswered = new Promise<void>((resolve) => {
		answerSession = resolve;
	});
	const http = mockFetch(async ({ method, path }) => {
		if (path === "/api/session") {
			await sessionAnswered;
			return new Response(null, { status: 503 });
		}
		if (path.endsWith("/sync"))
			return { triggered: true, requestedAt: Date.now() };
		if (method === "POST" && path.endsWith("/outbox"))
			return { outboxMessageId: "draft-new" };
		return {};
	});
	const syncs = () => http.to("/acc-1/sync").length;
	const creates = () =>
		http.calls.filter(
			(call) => call.method === "POST" && call.path.endsWith("/outbox"),
		).length;
	const marked = () =>
		http.calls.flatMap((call) => {
			const ids = call.body?.messageIds;
			return Array.isArray(ids) ? ids : [];
		});
	const checked = checkSession().catch(() => undefined);
	const doms = [
		mount(
			createElement(MailFreshnessProvider, {
				accounts: [makeAccount({ accountId: "acc-1", lastSyncAt: 0 })],
				// biome-ignore lint/correctness/noChildrenProp: the provider requires children in its props
				children: null,
			}),
		),
		mount(createElement(Writer)),
		mount(createElement(Reader, { messageId: "kept-open" })),
	];
	const closed = mount(createElement(Reader, { messageId: "closed-first" }));
	try {
		await doms[1].flush();
		act(() =>
			save({
				accountId: "acc-1",
				toAddresses: ["friend@example.com"],
				subject: "Scheduled before the check",
			}),
		);
		await doms[0].wait(3300);
		closed.close();
		assert.equal(syncs(), 0);
		assert.equal(creates(), 0);
		assert.deepEqual(marked(), []);

		answerSession();
		await checked;
		await doms[0].waitFor(
			() => syncs() === 1 && creates() === 1 && marked().length === 1,
			"the held writes ran once the check failed",
		);
		assert.deepEqual(marked(), ["kept-open"]);
	} finally {
		for (const dom of doms) dom.close();
		http.restore();
	}
});
