import type { RemitImapDescribeMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { UnrecoverableBodyError } from "@remit/data-ports/errors";
import type {
	QuotedBlock,
	QuotedSourceBody,
	QuoteKind,
} from "@remit/data-ports/quoted-message";
import { type RichTextValue, wrapWithLanguage } from "@remit/ui";
import type { ComposeBodyMode } from "@remit/ui/rich-text";
import { getLocale, toDate } from "../../lib/format";
import { getRuntimeConfig } from "../../runtime-config";

/**
 * The rules every surface that writes mail quotes by. They bring an HTML
 * parser, so the composer loads them when it has something to quote and hands
 * them in here: importing a value from that module would load it for everybody.
 */
type QuoteRules = typeof import("@remit/data-ports/quoted-message");

/** The original, as the message being written will carry it. */
export type QuotedOriginal = QuotedBlock & Pick<QuoteRules, "textAboveQuote">;

/**
 * What the rules may count for one quote. Measured in Chrome at this limit: at
 * most 170 MB more in the tab, and two seconds on a processor slowed down four
 * times. Twice as much took three seconds, and up to four more for a save.
 */
const QUOTE_MEMORY_BYTES = 64 * 1024 * 1024;

/** Whether this host takes the quote, counted as a draft in this mode sends it. */
export const quoteFits = (
	{ text, html }: QuotedBlock,
	bodyMode: ComposeBodyMode,
): boolean => {
	const { quoteMaxBytes } = getRuntimeConfig();
	if (quoteMaxBytes === undefined) return true;
	const sent = { textBody: text, htmlBody: bodyMode === "plain" ? "" : html };
	return new Blob([JSON.stringify(sent)]).size <= quoteMaxBytes;
};

/** The original with its date in the reader's own language and time zone. */
export const quoteOriginal = (
	rules: QuoteRules,
	kind: QuoteKind,
	envelope: RemitImapDescribeMessageResponse["envelope"],
	body: QuotedSourceBody,
): QuotedOriginal | "too-large" => {
	try {
		const block = rules.buildQuotedBlock(
			kind,
			{ ...envelope, date: toDate(envelope.date).getTime() },
			body,
			{ locale: getLocale() },
			QUOTE_MEMORY_BYTES,
		);
		return { ...block, textAboveQuote: rules.textAboveQuote };
	} catch (error) {
		if (error instanceof UnrecoverableBodyError) return "too-large";
		throw error;
	}
};

/**
 * What the two body columns carry for this mode.
 *
 * Plain mode writes the empty string rather than omitting `htmlBody`: absent
 * means "leave alone" at every layer below, so a plain draft that omitted it
 * would send the HTML it was written as before the switch. The empty string is
 * defined, so the repository's update guard clears the column, and nodemailer
 * branches on the value being truthy — an empty one builds no HTML alternative
 * and the message leaves as a single `text/plain` part. It is also why the
 * quote reaches a plain message through `textBody` alone: putting its markup in
 * `htmlBody` would reopen the draft as rich and send the recipient an HTML
 * alternative of a message written as plain text.
 *
 * Rich mode leaves `htmlBody` alone while it has nothing to say, so the moments
 * before the lazily-loaded editor reports its document cannot write a draft
 * back as plain. A quote is something to say, so a send pressed in those
 * moments still carries the message it quotes.
 */
export const outgoingBody = (
	bodyMode: ComposeBodyMode,
	body: RichTextValue,
	language: string,
	quoted: QuotedOriginal | undefined,
): { textBody: string | undefined; htmlBody: string | undefined } => {
	const text = quoted
		? quoted.textAboveQuote(body.text, quoted.text)
		: body.text;
	if (bodyMode === "plain")
		// Absent would keep the text that was cleared, as it would the HTML.
		return { textBody: text, htmlBody: "" };
	const html = quoted ? `${body.html}${quoted.html}` : body.html;
	return {
		textBody: text,
		htmlBody: html ? wrapWithLanguage(html, language) : undefined,
	};
};
