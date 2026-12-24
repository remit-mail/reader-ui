import assert from "node:assert/strict";
import { it } from "node:test";
import { deriveCopiedAttachmentId } from "@remit/data-ports/id";
import { copiedAttachmentId } from "./copied-attachment-id";

it("a copy has the id that the server gives it", () => {
	for (const part of ["2", "1.2.3"])
		assert.equal(
			copiedAttachmentId("draft-1", "msg-1", part),
			deriveCopiedAttachmentId("draft-1", "msg-1", part),
		);
});
