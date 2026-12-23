import { escapeHtml, textToHtml } from "@remit/data-ports/text-html";
import {
	type ComposeQuoteMissingReason,
	modeOfDraft,
	unwrapLanguage,
} from "@remit/ui";
import type { ComposeBodyMode } from "@remit/ui/rich-text";

const WITHOUT_ORIGINAL =
	/^<div data-(refused-forward|forward-of)="([^"]+)" data-mode="(rich|plain)">(.*)<\/div>$/s;

/** Why a forward has no original in it: it was refused, or this one has not loaded. */
export type WithoutOriginal =
	| { refusal: ComposeQuoteMissingReason; originalId?: undefined }
	| { originalId: string; refusal?: undefined };

/**
 * The HTML a forward without its original is saved with. A draft has no field
 * for that, so it wraps the HTML, as the language does, and every browser that
 * opens the draft finds it. A plain draft saves no HTML otherwise, so its text
 * is in here too: whatever else reads this HTML then finds what was written.
 */
export const markWithoutOriginal = (
	{ refusal, originalId }: WithoutOriginal,
	mode: ComposeBodyMode,
	{ textBody = "", htmlBody = "" }: { textBody?: string; htmlBody?: string },
): string => {
	const why = refusal
		? `data-refused-forward="${refusal}"`
		: `data-forward-of="${escapeHtml(originalId)}"`;
	return `<div ${why} data-mode="${mode}">${mode === "plain" ? textToHtml(textBody) : htmlBody}</div>`;
};

/** A draft's HTML as the editor opens it, and what was saved around it. */
export const readDraftHtml = (
	htmlBody = "",
): {
	html: string;
	language: string | null;
	mode: ComposeBodyMode;
	withoutOriginal: WithoutOriginal | undefined;
} => {
	const marked = WITHOUT_ORIGINAL.exec(htmlBody);
	if (!marked)
		return {
			...unwrapLanguage(htmlBody),
			mode: modeOfDraft(htmlBody),
			withoutOriginal: undefined,
		};
	const [, why, value, mode, html] = marked;
	return {
		...unwrapLanguage(mode === "plain" ? "" : html),
		mode: mode as ComposeBodyMode,
		withoutOriginal:
			why === "forward-of"
				? { originalId: value }
				: { refusal: value as ComposeQuoteMissingReason },
	};
};
