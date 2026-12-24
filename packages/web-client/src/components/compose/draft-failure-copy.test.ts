import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ChangedElsewhereError } from "../../hooks/useSaveDraft";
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
const left = {
	subject: "Lunch",
	hasId: true,
	mode: "new",
	newIsOpen: false,
} as const;

describe("what the composer says about a failure", () => {
	it("gives the next step instead of a status", () => {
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

	it("says that nothing was saved over a draft that was changed elsewhere", () => {
		const changed = new ChangedElsewhereError();
		assert.equal(
			leftSaveFailedDetail(changed, left),
			`"Lunch" wasn't saved. It was changed somewhere else. Open it again: your text is still there.`,
		);
		assert.equal(sendFailedDetail(changed), "It was changed somewhere else.");
	});

	it("points at Drafts before a first save is done again", () => {
		assert.equal(
			leftSendFailedDetail(lost, { ...left, hasId: false }, false),
			`"Lunch" wasn't sent. Remit didn't answer. Look in Drafts first. If it isn't there, start a new message: your text is still there.`,
		);
		assert.match(
			leftSaveFailedDetail(lost, { ...left, hasId: false, newIsOpen: true }),
			/close this message and start a new one: your text is still there\.$/,
		);
	});
});
