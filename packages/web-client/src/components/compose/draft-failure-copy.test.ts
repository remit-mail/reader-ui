import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { wrapHttpFailure } from "../../lib/api";
import { NetworkError } from "../../lib/network-error";
import {
	leftSaveFailedDetail,
	leftSendFailedDetail,
	saveFailedDetail,
	sendFailedDetail,
} from "./draft-failure-copy";

const lost = new NetworkError(new TypeError("Failed to fetch"));
const broken = wrapHttpFailure(undefined, 503);
const refused = wrapHttpFailure({ message: "Choose another account." }, 409);
const left = { subject: "Lunch", hasId: true, mode: "new" } as const;

describe("what the composer says about a failure", () => {
	it("gives the next step instead of the browser's words or a status", () => {
		assert.equal(
			sendFailedDetail(lost),
			"Remit didn't answer. Press Send again. It won't go out twice.",
		);
		assert.equal(
			saveFailedDetail(broken),
			"Something went wrong in Remit. Your text is still here. Change something to save it again.",
		);
	});

	it("keeps the server's own sentence for a refusal", () => {
		assert.equal(sendFailedDetail(refused), "Choose another account.");
		assert.equal(saveFailedDetail(refused), "Choose another account.");
		assert.match(
			leftSaveFailedDetail(refused, left),
			/^"Lunch" wasn't saved\./,
		);
	});

	it("doesn't know what became of a message whose answer was lost", () => {
		assert.match(
			leftSaveFailedDetail(lost, left),
			/^"Lunch" may not have been saved\./,
		);
		assert.match(
			leftSendFailedDetail(lost, left, true),
			/^"Lunch" may not have been sent\./,
		);
	});

	it("points at Drafts before a first save is done again", () => {
		assert.equal(
			leftSendFailedDetail(lost, { ...left, hasId: false }, false),
			`"Lunch" wasn't sent. Remit didn't answer. Look in Drafts first. If it isn't there, start a new message: your text is still there.`,
		);
	});
});
