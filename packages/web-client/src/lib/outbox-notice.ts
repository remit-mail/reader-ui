import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import type { OutboxWord, PageBannerSeverity } from "@remit/ui";
import { needsALook, outboxWord, recipientsOf } from "./outbox-status";

type Mail = RemitImapOutboxMessageResponse;

/** The words that get a notice. */
export type NoticeWord = Extract<OutboxWord, "notSent" | "mayHaveBeenSent">;

const COPY: Record<
	NoticeWord,
	{ severity: PageBannerSeverity; one: string; several: string }
> = {
	notSent: {
		severity: "error",
		one: "Message not sent",
		several: "messages not sent",
	},
	mayHaveBeenSent: {
		severity: "warning",
		one: "Message may have been sent",
		several: "messages may have been sent",
	},
};

const MOST_ADDRESSES = 3;

/** Three addresses at most, each of them once. */
const addressesOf = (mails: readonly Mail[]): string => {
	const addresses = [...new Set(mails.map(recipientsOf))];
	const others = addresses.length - MOST_ADDRESSES;
	return new Intl.ListFormat("en-GB").format([
		...addresses.slice(0, MOST_ADDRESSES),
		...(others > 0 ? [`${others} more`] : []),
	]);
};

export interface OutboxNotice {
	severity: PageBannerSeverity;
	title: string;
	detail: string;
	/** The mail it is about, when it is about one. */
	outboxMessageId?: string;
	/** The newest `updatedAt` of its mails. */
	updatedAt: number;
}

/** What happened and to which mails, about the ones that changed after `seenUntil`. */
export const outboxNotice = (
	mails: readonly Mail[],
	word: NoticeWord,
	seenUntil: number,
): OutboxNotice | undefined => {
	const unseen = mails.filter(
		(mail) =>
			needsALook(mail) &&
			outboxWord(mail) === word &&
			mail.updatedAt > seenUntil,
	);
	const [first] = unseen;
	if (!first) return undefined;
	const { severity, one, several } = COPY[word];
	const updatedAt = Math.max(...unseen.map((mail) => mail.updatedAt));
	if (unseen.length > 1)
		return {
			severity,
			title: `${unseen.length} ${several}`,
			detail: `To ${addressesOf(unseen)}`,
			updatedAt,
		};
	return {
		severity,
		title: one,
		detail: `"${first.subject || "No subject"}" to ${recipientsOf(first)}`,
		outboxMessageId: first.outboxMessageId,
		updatedAt,
	};
};

const seenKey = (word: NoticeWord): string => `remit:outbox-seen:${word}`;

/** The newest `updatedAt` somebody has seen on this device of the mails with this word. */
export const readSeenUntil = (word: NoticeWord): number => {
	try {
		return Number(localStorage.getItem(seenKey(word)));
	} catch {
		return 0;
	}
};

export const writeSeenUntil = (word: NoticeWord, updatedAt: number): void => {
	try {
		localStorage.setItem(seenKey(word), String(updatedAt));
	} catch {
		// Without storage the app says it again after a reload.
	}
};
