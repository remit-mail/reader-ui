import { textToHtml } from "@remit/data-ports/text-html";
import {
	type ComposeQuoteMissingReason,
	modeOfDraft,
	unwrapLanguage,
} from "@remit/ui";
import type { ComposeBodyMode } from "@remit/ui/rich-text";

const REFUSED_FORWARD =
	/^<div data-refused-forward="(attachments-only|too-large)" data-mode="(rich|plain)">(.*)<\/div>$/s;

/**
 * The HTML a refused forward is saved with. A draft has no field for the
 * refusal, so it wraps the HTML, as the language does, and every browser that
 * opens the draft finds it. A plain draft saves no HTML otherwise, so its text
 * is in here too: whatever else reads this HTML then finds what was written.
 */
export const markRefusedForward = (
	reason: ComposeQuoteMissingReason,
	mode: ComposeBodyMode,
	{ textBody = "", htmlBody = "" }: { textBody?: string; htmlBody?: string },
): string =>
	`<div data-refused-forward="${reason}" data-mode="${mode}">${mode === "plain" ? textToHtml(textBody) : htmlBody}</div>`;

/** A draft's HTML as the editor opens it, and what was saved around it. */
export const readDraftHtml = (
	htmlBody = "",
): {
	html: string;
	language: string | null;
	mode: ComposeBodyMode;
	refusal: ComposeQuoteMissingReason | undefined;
} => {
	const refused = REFUSED_FORWARD.exec(htmlBody);
	if (!refused)
		return {
			...unwrapLanguage(htmlBody),
			mode: modeOfDraft(htmlBody),
			refusal: undefined,
		};
	const [, reason, mode, html] = refused;
	return {
		...unwrapLanguage(mode === "plain" ? "" : html),
		mode: mode as ComposeBodyMode,
		refusal: reason as ComposeQuoteMissingReason,
	};
};
