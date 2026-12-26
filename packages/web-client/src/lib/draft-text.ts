import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { v5 as uuidv5 } from "uuid";
import type { DraftData } from "../hooks/useSaveDraft";

/** A text of a draft that is kept apart from it. */
export interface OtherText {
	edits: DraftData;
	/** Otherwise it came from another device or tab. */
	isTypedHere: boolean;
	/** What the draft was called then, for when it is gone. */
	draftSubject: string;
}

const NAMESPACE = "3f0c1f0e-6f0b-4c52-9d5a-5b7f6f1f8d11";

/**
 * Tells two texts of one draft apart. The draft's `updatedAt` can't: it also
 * moves when a file is added or a Send fails, and after a save whose answer was
 * lost. Short, because the tab keeps one for each save without an answer.
 */
export const textIdOf = ({
	toAddresses,
	ccAddresses = [],
	bccAddresses = [],
	subject = "",
	textBody = "",
	htmlBody = "",
}: Partial<DraftData>): string =>
	uuidv5(
		JSON.stringify([
			toAddresses,
			ccAddresses,
			bccAddresses,
			subject,
			textBody,
			htmlBody,
		]),
		NAMESPACE,
	);

export const editsIn = ({
	accountId,
	toAddresses,
	ccAddresses,
	bccAddresses,
	subject = "",
	textBody,
	htmlBody,
	inReplyTo,
	references,
	missingOriginalId,
}: RemitImapOutboxMessageResponse): DraftData => ({
	accountId,
	toAddresses,
	ccAddresses,
	bccAddresses,
	subject,
	textBody,
	htmlBody,
	inReplyTo,
	references,
	missingOriginalId,
});
