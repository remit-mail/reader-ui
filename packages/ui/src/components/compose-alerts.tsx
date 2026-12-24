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
 * The source has no text. A forward still takes its files along, so it is
 * refused only when there are none either: it would arrive holding only what the
 * sender typed. A reply still carries the answer and the thread it belongs to,
 * so it goes out and these words say the original is not quoted in it. See #1030.
 */
export const NO_QUOTABLE_BODY_FORWARD_MESSAGE =
	"This message has no text and no files that can come along, so nothing of it would arrive. To pass something on, attach it to a new message.";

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

/** More would push the address off a phone. */
const MAX_LISTED = 3;

const listed = (leftBehind: readonly string[]): string => {
	const more = leftBehind.length - MAX_LISTED;
	return new Intl.ListFormat("en-GB").format(
		more > 0
			? [...leftBehind.slice(0, MAX_LISTED), `${more} more`]
			: leftBehind,
	);
};

/** Shown above the compose form when the source cannot be quoted. */
export const ComposeQuoteMissingAlert = ({
	mode,
	reason,
	leftBehind = [],
}: {
	mode: ComposeQuoteMode;
	reason: ComposeQuoteMissingReason;
	/** The pictures of the original that can't come along. */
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
 * Shown on a forward that can't take everything of its original along. Send waits
 * until the person has taken the refused files out, one by one or here.
 */
export const ComposeLeftBehindAlert = ({
	pictures,
	files,
	onLeaveOut,
}: {
	/** Pictures that are no file of their own, in words. */
	pictures: readonly string[];
	/** Files that the server refused, and why. */
	files: readonly { filename: string; reason: string }[];
	/** Takes the refused files out of the message. */
	onLeaveOut: () => void;
}) => {
	const reasons = new Set(files.map(({ reason }) => reason));
	return (
		<Alert
			data-testid="compose-left-behind"
			className="mx-2 my-2 w-auto *:[svg]:text-warning"
		>
			<TriangleAlert aria-hidden="true" />
			<AlertTitle>Not included in this forward</AlertTitle>
			<AlertDescription className="wrap-anywhere">
				<p className="text-foreground">
					{listed([...files.map(({ filename }) => filename), ...pictures])}
				</p>
				{files.length > 0 ? (
					<>
						<p>
							{reasons.size === 1
								? files[0]?.reason
								: "The list of files says why."}
						</p>
						<Button
							size="sm"
							variant="secondary"
							className="mt-2 min-h-11 desktop:min-h-7"
							onClick={onLeaveOut}
						>
							Go on without {files.length === 1 ? "it" : "them"}
						</Button>
					</>
				) : null}
			</AlertDescription>
		</Alert>
	);
};
