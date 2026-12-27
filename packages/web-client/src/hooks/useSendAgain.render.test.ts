import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { createElement } from "react";
import { newOpenDraft } from "../lib/open-draft";
import { invitations, notSent } from "../mocks/story-frame/outbox-mails";
import { createDomHarness, type DomHarness } from "../test-support/dom";
import { type HttpMock, httpError, mockFetch } from "../test-support/http";
import "../lib/client";
import { useSendAgain } from "./useSendAgain";

let harness: DomHarness;
let http: HttpMock;

afterEach(() => {
	harness.close();
	http.restore();
});

/** Presses Send again for two mails, and waits until it says that it couldn't. */
const pressAndFail = async (status: string) => {
	http = mockFetch(({ method }) =>
		method === "GET" ? { ...notSent, status } : httpError(409),
	);
	harness = createDomHarness();
	let sendAgain: ReturnType<typeof useSendAgain> | undefined;
	const Probe = () => {
		sendAgain = useSendAgain();
		return null;
	};
	harness.renderApp(createElement(Probe));
	sendAgain?.mutate(invitations(notSent, 2));
	await harness.waitFor(() => sendAgain?.isError === true, "the refusal");
};

it("lets remit refuse a mail that may have arrived, and stops there", async () => {
	await pressAndFail("failed");
	const sends = http.to("/send");
	assert.equal(sends.length, 1);
	assert.match(sends[0]?.url ?? "", /\/send\?mayHaveArrived=false$/);
});

it("doesn't send a mail that somebody made a draft of", async () => {
	await pressAndFail("draft");
	assert.equal(http.to("/send").length, 0);
});

it("doesn't send a mail while an edit of it waits to be saved", async () => {
	const [mail] = invitations(notSent, 1);
	const draft = newOpenDraft(mail?.outboxMessageId);
	draft.cancelScheduled = () => undefined;
	await pressAndFail("failed");
	draft.cancelScheduled = undefined;
	assert.equal(http.to("/send").length, 0);
});
