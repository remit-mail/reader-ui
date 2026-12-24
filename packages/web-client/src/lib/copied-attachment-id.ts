import { v5 as uuidv5 } from "uuid";

const REMIT_NAMESPACE = "9e89694d-214b-4d9b-99f5-214b4d9b99f5";

/**
 * The id the server gives a file that is copied from a mail to a draft, so the
 * composer knows a copy that is there already. The rule is
 * `deriveCopiedAttachmentId` in `@remit/data-ports/id`, which a browser can't
 * load, because that module needs `node:crypto`.
 */
export const copiedAttachmentId = (
	outboxMessageId: string,
	messageId: string,
	partPath: string,
): string =>
	BigInt(
		`0x${uuidv5(
			`copiedattachment:${outboxMessageId}:${messageId}:${partPath}`,
			REMIT_NAMESPACE,
		).replaceAll("-", "")}`,
	)
		.toString(36)
		.padStart(25, "0");
