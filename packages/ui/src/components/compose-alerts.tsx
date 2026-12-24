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
 * The source has no text — it is files or pictures and nothing else.
 *
 * A forward of one has nothing of the original to carry: the composer sends a
 * text body and an html body, and no attachments, so the message would arrive
 * holding only what the sender typed. Send refuses with these words. A reply
 * still carries the answer and the thread it belongs to, so it goes out and
 * these words say the original is not quoted in it. See #1030.
 */
export const NO_QUOTABLE_BODY_FORWARD_MESSAGE =
	"This message has no text, and files and pictures aren't forwarded, so nothing of the original would arrive. To pass them on, attach them to a new message.";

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

const listed = (leftBehind: readonly string[]): string =>
	new Intl.ListFormat("en-GB").format(leftBehind);

/** Shown above the compose form when the source cannot be quoted. */
export const ComposeQuoteMissingAlert = ({
	mode,
	reason,
	leftBehind = [],
}: {
	mode: ComposeQuoteMode;
	reason: ComposeQuoteMissingReason;
	/** The files and pictures of the original, where a forward leaves them out. */
	leftBehind?: readonly string[];
}) => (
	<Alert
		data-testid="compose-quote-missing"
		className="mx-2 my-2 w-auto *:[svg]:text-warning"
	>
		<TriangleAlert aria-hidden="true" />
		<AlertDescription className="wrap-anywhere">
			<p>{composeQuoteMissingMessage(mode, reason)}</p>
			{leftBehind.length > 0 ? (
				<p>Not included: {listed(leftBehind)}.</p>
			) : null}
		</AlertDescription>
	</Alert>
);

/**
 * Shown on a forward that goes out without the files and pictures of its
 * original. That mail is often still open beside it, with its files in view, so
 * the title says that they are not in this one.
 */
export const ComposeLeftBehindAlert = ({
	leftBehind,
}: {
	/** Absent for a saved forward, which doesn't say what its original held. */
	leftBehind?: readonly string[];
}) => (
	<Alert
		data-testid="compose-left-behind"
		className="mx-2 my-2 w-auto *:[svg]:text-warning"
	>
		<TriangleAlert aria-hidden="true" />
		{leftBehind ? (
			<>
				<AlertTitle>Not included in this forward</AlertTitle>
				<AlertDescription className="wrap-anywhere">
					<p className="text-foreground">{listed(leftBehind)}</p>
					<p>
						Only the text of the original message goes along. Attach what you
						want to send with it.
					</p>
				</AlertDescription>
			</>
		) : (
			<AlertDescription className="text-foreground">
				Files and pictures of the original message only go along if they are
				attached here.
			</AlertDescription>
		)}
	</Alert>
);
