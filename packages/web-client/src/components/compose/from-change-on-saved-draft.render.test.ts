/**
 * The composer let the person pick another From account on a saved draft and
 * never told the server, so the mail left from the first account.
 *
 * The stub keeps a draft the way the server does and records what a send takes.
 */

import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	RouterContextProvider,
} from "@tanstack/react-router";
import { createElement } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { ComposeForm } from "./ComposeForm";
import { ComposeProvider } from "./ComposeProvider";

(globalThis as { self?: typeof globalThis }).self ??= globalThis;

const DRAFT_ID = "draft-1";

const accounts = ["first", "second"].map((name) => ({
	accountId: `acc-${name}`,
	email: `${name}@example.com`,
	smtpEnabled: true,
})) as unknown as RemitImapAccountResponse[];
const [first, second] = accounts;

const savedDraft = {
	outboxMessageId: DRAFT_ID,
	accountId: first.accountId,
	fromAddress: first.email,
	toAddresses: ["recipient@example.com"],
	ccAddresses: [],
	bccAddresses: [],
	subject: "Subject",
	textBody: "Text",
	htmlBody: "",
	references: [],
	attachments: [],
	status: "draft",
};

let harness: DomHarness;
let http: HttpMock;
let sent: Record<string, unknown> | undefined;

afterEach(() => {
	harness.close();
	http.restore();
});

const mount = async (status: string): Promise<void> => {
	let stored: Record<string, unknown> = { ...savedDraft, status };
	sent = undefined;
	http = mockFetch((call) => {
		if (call.path.endsWith("/config")) return { accounts };
		if (call.path.endsWith("/send")) sent = stored;
		else if (call.method === "PATCH") stored = { ...stored, ...call.body };
		return stored;
	});
	harness = createDomHarness();
	harness.renderApp(
		createElement(RouterContextProvider, {
			router: createRouter({
				routeTree: createRootRoute(),
				history: createMemoryHistory({ initialEntries: ["/"] }),
			}) as unknown as AnyRouter,
			// biome-ignore lint/correctness/noChildrenProp: RouterContextProvider types `children` as a required prop, which createElement's rest-argument form does not satisfy
			children: createElement(
				ComposeProvider,
				null,
				createElement(ComposeForm, {
					mode: "new",
					account: first,
					outboxMessageId: DRAFT_ID,
					onDraftCreated: () => undefined,
					onClose: () => undefined,
				}),
			),
		}),
	);
	await harness.waitFor(
		() =>
			harness.query('[aria-label="Remove recipient@example.com"]') !== null,
		"the draft is on screen",
	);
};

const from = () => {
	const picker = harness.query("#from-account-selector");
	assert.ok(picker);
	return picker;
};

describe("a saved draft whose From is changed", () => {
	for (const status of ["draft", "failed"]) {
		it(`is sent from the account on screen, opened as ${status}`, async () => {
			await mount(status);
			harness.select(from(), second.email);
			assert.equal(harness.selected(from()), second.email);

			harness.click(harness.byText("button", "Send"));
			await harness.waitFor(() => sent !== undefined, "the send went out");

			const update = http.calls.filter((call) => call.method === "PATCH").at(-1);
			assert.equal(sent?.accountId, second.accountId);
		});
	}
});
