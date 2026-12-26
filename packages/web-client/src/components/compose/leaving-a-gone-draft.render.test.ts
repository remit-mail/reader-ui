/**
 * A draft can be sent or deleted somewhere else while somebody types in it here.
 * Its text can't be saved there any more, and it is a new draft from the moment
 * somebody leaves it, whichever way they go.
 */

import assert from "node:assert/strict";
import { type TestContext, test } from "node:test";
import type { RemitImapDescribeMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { act, createElement } from "react";
import { dropWaitingText, waitingTexts } from "../../hooks/useSaveDraft";
import { noopTelemetry } from "../../lib/telemetry";
import {
	createAppRouter,
	createBrowserHistory,
	createDomHarness,
	RouterProvider,
} from "../../test-support/browser-app";
import {
	makeAccount,
	makeConfig,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../../test-support/fixtures";
import { httpError, mockFetch } from "../../test-support/http";
import { assertReportsHoldNoMail } from "../../test-support/public-report";

const AUTOSAVE_MS = 2200;
let run = 0;

const answered = {
	message: {
		messageId: "msg-1",
		mailboxId: "mbx-inbox",
		uid: 1,
		rfc822Size: 512,
		internalDate: 1_767_225_600_000,
		status: "active",
		syncStatus: "pending",
		abandonedMutation: "none",
		spamVerdict: { state: "NotChecked" },
		spamCleared: false,
	},
	envelope: {
		messageId: "msg-1",
		date: 1_767_225_600_000,
		subject: "Lunch",
		messageIdValue: "<lunch-1@example.com>",
		from: [],
		to: [],
		cc: [],
		bcc: [],
		replyTo: [],
		category: "uncategorized",
		senderTrust: "unknown",
	},
	flags: ["\\Seen"],
	bodyParts: [],
	references: [],
} satisfies RemitImapDescribeMessageResponse;

/** The app with a draft open at `folder`, in which somebody types once it is gone. */
const typeInGoneDraft = async (
	t: TestContext,
	{
		width,
		folder,
		status,
		isRemitAway = false,
	}: {
		width: number;
		folder: string;
		status?: "sending" | "unfiled";
		isRemitAway?: boolean;
	},
) => {
	run += 1;
	const id = `gone-${run}`;
	const typed = `Typed here ${run}`;
	const created: unknown[] = [];
	const written: unknown[] = [];
	let isGone = false;
	const draft = {
		outboxMessageId: id,
		accountId: "acc-1",
		fromAddress: "alice@example.com",
		toAddresses: ["friend@example.com"],
		ccAddresses: [],
		bccAddresses: [],
		references: [],
		attachments: [],
		subject: "Lunch",
		textBody: "Body",
		status: "draft",
	};
	const http = mockFetch(({ path, method, body }) => {
		if (path === "/config")
			return makeConfig([makeAccount({ accountId: "acc-1" })]);
		if (path === "/settings") return makeUserSettings();
		if (path === "/sidebar") return makeSidebar([]);
		if (path.endsWith("/threads/thread-1/messages"))
			return { items: [makeThreadMessage({ messageId: "msg-1" })] };
		if (path.endsWith("/messages/msg-1")) return answered;
		if (path.endsWith("/outbox") && method === "POST") {
			if (isRemitAway) return httpError(503);
			created.push(body?.subject);
			return { ...draft, ...body, outboxMessageId: `new-${run}` };
		}
		if (path.includes(`/outbox/${id}`)) {
			if (!isGone) return draft;
			if (!status) return httpError(404, "Not found");
			if (method === "GET") return { ...draft, status };
			// Remit takes an edit of an unfiled mail, and makes a draft of it.
			written.push(body?.subject);
			return status === "unfiled"
				? { ...draft, ...body }
				: httpError(409, `This message is already ${status}.`);
		}
		return { items: [] };
	});
	window.history.replaceState(null, "", "/mail/inbox");
	const history = createBrowserHistory();
	const dom = createDomHarness({ viewportWidth: width });
	t.after(() => {
		assertReportsHoldNoMail();
		dom.close();
		history.destroy();
		http.restore();
		// The next test would save it.
		for (const { key } of waitingTexts()) dropWaitingText(key);
	});
	const router = createAppRouter(dom.queryClient, noopTelemetry, history);
	await router.load();
	dom.renderApp(createElement(RouterProvider, { router }));
	const go = (to: string) => act(() => router.navigate({ to }));
	const subject = () =>
		document.querySelector<HTMLInputElement>("input[data-subject-field]");
	const shown = () => document.body.textContent ?? "";
	const isKnown = () =>
		dom.waitFor(
			() => /What you typed goes to Drafts when you leave/.test(shown()),
			"the alert",
			4000,
		);

	await go(`${folder}/${id}`);
	await dom.waitFor(() => subject()?.value === "Lunch", "it", 10_000);
	await dom.wait(50);
	isGone = true;
	dom.type(subject() as HTMLInputElement, typed);
	return { dom, go, subject, shown, isKnown, typed, created, written };
};

for (const width of [1440, 390])
	for (const wayOut of ["Close", "Back", "another folder"])
		for (const known of [true, false])
			test(`text typed in a draft that is gone is a new draft after ${wayOut} at ${width} pixels, left ${known ? "after" : "before"} the app knew`, async (t) => {
				const { dom, go, subject, shown, isKnown, typed, created } =
					await typeInGoneDraft(t, { width, folder: "/mail/inbox/compose" });
				if (known) await isKnown();

				if (wayOut === "Back") await act(() => window.history.back());
				else if (wayOut === "Close")
					dom.click(
						document.querySelector('button[aria-label="Close"]') as Element,
					);
				else await go("/mail/flagged");
				await dom.waitFor(() => subject() === null, "the message to go", 4000);
				await dom.waitFor(() => created.length > 0, "the new draft", 4000);
				await dom.wait(200);
				assert.doesNotMatch(shown(), /Discard draft/);
				// Whoever saw the alert knows, so nothing is said twice.
				const said = `Your text is a new draft"${typed}" was moved, sent or deleted somewhere else. Look in the Outbox and Sent before you send it.`;
				assert.equal(shown().includes(said), !known);
				assert.doesNotMatch(shown(), /Couldn't save draft/);

				await go("/mail/inbox/compose");
				await dom.wait(AUTOSAVE_MS);
				assert.equal(subject()?.value, "");
				assert.deepEqual(created, [typed]);
			});

for (const status of ["sending", "unfiled"] as const)
	test(`text typed in a draft that another device sent is a new draft, while that mail is ${status}`, async (t) => {
		const { dom, go, subject, shown, isKnown, typed, created, written } =
			await typeInGoneDraft(t, {
				width: 1440,
				folder: "/mail/inbox/compose",
				status,
			});
		await isKnown();
		assert.doesNotMatch(shown(), /Couldn't save draft/);

		await go("/mail/flagged");
		await dom.waitFor(() => created.length > 0, "the new draft", 4000);
		await go("/mail/inbox/compose");
		await dom.wait(AUTOSAVE_MS);

		assert.equal(subject()?.value, "");
		assert.deepEqual(created, [typed]);
		assert.deepEqual(written, []);
	});

for (const isSaved of [true, false])
	test(`the notice after Send and leave says where the text of a gone draft is when it ${isSaved ? "is" : "isn't"} saved`, async (t) => {
		const { dom, go, shown, typed, created } = await typeInGoneDraft(t, {
			width: 1440,
			folder: "/mail/inbox/compose",
			isRemitAway: !isSaved,
		});
		dom.click(dom.byText("button", "Send"));
		await go("/mail/flagged");
		const whereIsIt = isSaved
			? "Your text is in Drafts."
			: "Your text isn't saved yet. Open it from Drafts in this tab.";
		await dom.waitFor(
			() =>
				shown().includes(
					`Couldn't send message"${typed}" was moved, sent or deleted somewhere else. ${whereIsIt} Look in the Outbox and Sent before you send it.Report an issue`,
				),
			"the whole notice",
			4000,
		);
		assert.deepEqual(created, isSaved ? [typed] : []);
		assert.ok(dom.byText("a", "Report an issue"));
	});

test("a reply whose draft is gone goes on as a new draft of that reply", async (t) => {
	const reply = "/mail/inbox/thread-1/msg-1/reply";
	const { dom, subject, shown, isKnown, typed, created } =
		await typeInGoneDraft(t, { width: 1440, folder: reply });
	await isKnown();

	dom.click(dom.byText("button", "Keep as a new draft"));
	await dom.waitFor(() => location.pathname === reply, "the reply", 4000);
	await dom.waitFor(() => subject()?.value === typed, "the text", 4000);
	assert.doesNotMatch(shown(), /when you leave/);
	await dom.waitFor(
		() => location.pathname === `${reply}/new-${run}`,
		"the new draft",
		4000,
	);
	assert.equal(subject()?.value, typed);
	assert.deepEqual(created, [typed]);
});
