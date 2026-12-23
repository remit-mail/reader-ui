import type { Ref } from "react";
import { ArrowRight, TriangleAlert } from "../icons.js";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert.js";
import { Button } from "./ui/button.js";

/**
 * The one sentence this failure gets. The alert states it, and Send refuses
 * with the same words — a second wording of the same fact reads as a second
 * problem.
 */
export const SMTP_MISSING_MESSAGE =
	"This account can't send mail until SMTP is configured.";

export interface ComposeSmtpAlertProps {
	onConfigure: () => void;
	/** The fix, so a blocked Send can put the cursor on it. */
	configureRef?: Ref<HTMLButtonElement>;
}

/**
 * Shown above the compose form when the selected account has no SMTP host.
 * There is no dismissal: Send stays blocked until the account is configured.
 * See issue #196.
 */
export const ComposeSmtpAlert = ({
	onConfigure,
	configureRef,
}: ComposeSmtpAlertProps) => (
	<Alert
		data-testid="compose-smtp-missing-banner"
		className="mx-2 my-2 w-auto *:[svg]:text-warning"
	>
		<TriangleAlert aria-hidden="true" />
		<AlertTitle>{SMTP_MISSING_MESSAGE}</AlertTitle>
		<AlertDescription>
			<Button
				ref={configureRef}
				size="sm"
				variant="secondary"
				className="mt-2"
				onClick={onConfigure}
				data-testid="compose-smtp-configure"
			>
				Configure SMTP
				<ArrowRight aria-hidden="true" />
			</Button>
		</AlertDescription>
	</Alert>
);

/** Which of the two composers is looking at a source it cannot quote. */
export type ComposeQuoteMode = "reply" | "forward";

/**
 * The source has no text or html part — it is attachments and nothing else.
 *
 * A forward of one has nothing of the original to carry: the composer sends a
 * text body and an html body, and no attachments, so the message would arrive
 * holding only what the sender typed. Send refuses with these words. A reply
 * still carries the answer and the thread it belongs to, so it goes out and
 * these words say the original is not quoted in it. See #1030.
 */
export const NO_QUOTABLE_BODY_FORWARD_MESSAGE =
	"This message is attachments only, and attachments aren't forwarded — a forward would arrive with nothing of the original in it.";

export const NO_QUOTABLE_BODY_REPLY_MESSAGE =
	"This message is attachments only, so there's nothing to quote and your reply goes out without the original.";

/** Why a source that did load cannot be quoted. */
export type ComposeQuoteMissingReason = "attachments-only" | "too-large";

const QUOTE_MISSING_MESSAGES: Record<
	ComposeQuoteMissingReason,
	Record<ComposeQuoteMode, string>
> = {
	"attachments-only": {
		reply: NO_QUOTABLE_BODY_REPLY_MESSAGE,
		forward: NO_QUOTABLE_BODY_FORWARD_MESSAGE,
	},
	"too-large": {
		reply:
			"This message is too large to quote, so your reply goes out without the original.",
		forward:
			"This message is too large to forward — a forward would arrive with nothing of the original in it.",
	},
};

export const composeQuoteMissingMessage = (
	mode: ComposeQuoteMode,
	reason: ComposeQuoteMissingReason,
): string => QUOTE_MISSING_MESSAGES[reason][mode];

/** Shown above the compose form when the source cannot be quoted. */
export const ComposeQuoteMissingAlert = ({
	mode,
	reason,
}: {
	mode: ComposeQuoteMode;
	reason: ComposeQuoteMissingReason;
}) => (
	<Alert
		data-testid="compose-quote-missing"
		className="mx-2 my-2 w-auto *:[svg]:text-warning"
	>
		<TriangleAlert aria-hidden="true" />
		<AlertDescription>
			{composeQuoteMissingMessage(mode, reason)}
		</AlertDescription>
	</Alert>
);
