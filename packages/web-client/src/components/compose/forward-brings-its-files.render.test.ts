/**
 * A forward is written by the app itself, not by the server's draft from a
 * message. Asserted on the requests and on the composer, because together they
 * are what the receiver gets and what the writer was told: a file of the
 * original has to be asked for, and has to be in the list of attached files.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type {
	RemitImapAccountResponse,
	RemitImapDescribeMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { createElement, useState } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockDraftFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";

const ACCOUNT_ID = "acc-1";
const DRAFT_ID = "ob-forward";

const account = {
	accountId: ACCOUNT_ID,
	email: "me@example.com",
	smtpEnabled: true,
} as unknown as RemitImapAccountResponse;

const part = (
	partPath: string,
	mediaType: string,
	mediaSubtype: string,
	more: Record<string, string> = {},
) => ({
	partPath,
	mediaType,
	mediaSubtype,
	isMultipart: false,
	contentUrl: `/content/msg-1/${partPath}`,
	sizeOctets: 1200,
	...more,
});

const TEXT = part("1", "TEXT", "PLAIN");
const HTML = part("1", "TEXT", "HTML");
const FILE = part("2", "APPLICATION", "PDF", {
	disposition: "attachment",
	dispositionFilename: "plan.pdf",
});
const PASTED = part("3", "IMAGE", "PNG", {
	disposition: "inline",
	dispositionFilename: "picture.png",
	contentId: "picture@example.com",
});
const PHOTO = part("1", "IMAGE", "PNG", {
	disposition: "inline",
	dispositionFilename: "photo.png",
});

const TEXT_BODY = "The text";
/** As the server stores it: the picture is written into the HTML. */
const pictureHtml = (words: string) =>
	`${words}<img src="data:image/png;base64,iVBORw0KGgo=">`;

const originalWith = (bodyParts: object[]) =>
	({
		message: { messageId: "msg-1" },
		envelope: {
			subject: "Plans",
			date: Date.UTC(2026, 5, 24, 9, 14),
			messageIdValue: "<m1@example.com>",
			from: [{ normalizedEmail: "dana@example.com", displayName: "Dana" }],
			replyTo: [],
			to: [{ normalizedEmail: "me@example.com" }],
			cc: [],
		},
		references: [],
		bodyParts,
	}) as unknown as RemitImapDescribeMessageResponse;

const outboxEntry = {
	outboxMessageId: DRAFT_ID,
	accountId: ACCOUNT_ID,
	fromAddress: account.email,
	toAddresses: ["bob@example.com"],
	attachments: [],
	ccAddresses: [],
	bccAddresses: [],
	references: [],
	subject: "Fwd: Plans",
	status: "draft",
};

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
});

const Opened = ({
	sourceMessage,
}: {
	sourceMessage: RemitImapDescribeMessageResponse;
}) => {
	const [draftId, setDraftId] = useState<string | undefined>(undefined);
	return createElement(ComposeForm, {
		mode: "forward",
		account,
		sourceMessage,
		outboxMessageId: draftId,
		onDraftCreated: setDraftId,
		onClose: () => {},
	});
};

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const rootRoute = createRootRoute();
const mailboxRoute = createRoute({
	getParentRoute: () => rootRoute,
	path: "/mail/$mailboxId",
	validateSearch: (search: Record<string, unknown>) => search,
});

const testRouter = (): AnyRouter =>
	createRouter({
		routeTree: rootRoute.addChildren([mailboxRoute]),
		history: createMemoryHistory({ initialEntries: ["/mail/mbx-1"] }),
	}) as unknown as AnyRouter;

/** Forwards the mail to somebody, up to and with the press on Send. */
const forward = async (
	bodyParts: object[],
	content: string,
): Promise<{ http: HttpMock; screen: DomHarness }> => {
	const attachments: object[] = [];
	const mock = mockDraftFetch((call) => {
		if (call.path.endsWith("/config")) return { accounts: [account] };
		if (call.path.startsWith("/content/")) {
			return new Response(content, {
				headers: {
					"content-type": content.startsWith("<") ? "text/html" : "text/plain",
				},
			});
		}
		if (call.path.endsWith("/attachments/from-message")) {
			const { partPath } = call.body as { partPath: string };
			const taken = bodyParts.find(
				(candidate) =>
					(candidate as { partPath: string }).partPath === partPath,
			) as { dispositionFilename: string; contentUrl: string };
			const copy = {
				outboxAttachmentId: `copy-${partPath}`,
				outboxMessageId: DRAFT_ID,
				filename: taken.dispositionFilename,
				contentType: "application/octet-stream",
				sizeBytes: 900,
				state: "Stored",
				contentId: `copy-${partPath}@remit`,
				contentUrl: taken.contentUrl,
			};
			attachments.push(copy);
			return copy;
		}
		return { ...outboxEntry, attachments };
	});
	const screen = createDomHarness();
	http = mock;
	harness = screen;
	screen.renderApp(
		createElement(RouterContextProvider, {
			router: testRouter(),
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ComposeProvider,
				null,
				createElement(Opened, { sourceMessage: originalWith(bodyParts) }),
			),
		}),
	);
	await screen.flush();
	await screen.wait(100);
	await screen.flush();

	const to = screen.query<HTMLInputElement>("#address-field-To");
	const send = screen.byText("button", "Send");
	assert.ok(to && send, "the composer is not mounted");
	screen.type(to, "bob@example.com");
	await screen.wait(1500);
	screen.click(send);
	await screen.flush();
	await screen.wait(100);
	return { http: mock, screen };
};

const ORIGINALS = [
	{
		what: "a file",
		bodyParts: [TEXT, FILE],
		content: TEXT_BODY,
		files: ["plan.pdf"],
	},
	{
		what: "a picture pasted into its text",
		bodyParts: [HTML, PASTED],
		content: pictureHtml("<p>The text</p>"),
		files: ["picture.png"],
	},
	{
		what: "a pasted picture and a file",
		bodyParts: [HTML, FILE, PASTED],
		content: pictureHtml("<p>The text</p>"),
		files: ["plan.pdf", "picture.png"],
	},
	{
		what: "only a pasted picture",
		bodyParts: [HTML, PASTED],
		content: pictureHtml("<p></p>"),
		files: ["picture.png"],
	},
	{
		what: "a picture and nothing else",
		bodyParts: [PHOTO],
		content: "",
		files: ["photo.png"],
	},
];

describe("a forward in the app of a mail with", () => {
	for (const { what, bodyParts, content, files } of ORIGINALS) {
		it(`${what} takes all of it along`, async () => {
			const { http, screen } = await forward(bodyParts, content);

			const asked = http
				.to("/attachments/from-message")
				.map(({ body }) => body?.partPath);
			const attached = screen.query("[data-testid=compose-attachments]");
			const sent = http.to("/send").length;

			assert.deepEqual(
				{
					sent,
					asked,
					named: files.filter((name) => attached?.textContent?.includes(name)),
				},
				{
					sent: 1,
					asked: bodyParts
						.filter((candidate) => candidate !== TEXT && candidate !== HTML)
						.map(({ partPath }) => partPath),
					named: files,
				},
			);
		});
	}
});
