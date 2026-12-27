import assert from "node:assert/strict";
import { afterEach, it } from "node:test";
import { createElement } from "react";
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

it("lets remit refuse a mail that may have arrived, and stops there", async () => {
	http = mockFetch(() => httpError(409));
	harness = createDomHarness();
	let sendAgain: ReturnType<typeof useSendAgain> | undefined;
	const Probe = () => {
		sendAgain = useSendAgain();
		return null;
	};
	harness.renderApp(createElement(Probe));

	sendAgain?.mutate(invitations(notSent, 2));
	await harness.waitFor(() => sendAgain?.isError === true, "the refusal");

	assert.equal(http.calls.length, 1);
	assert.match(http.calls[0]?.url ?? "", /\/send\?mayHaveArrived=false$/);
});
