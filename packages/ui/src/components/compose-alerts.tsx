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

const listed = (pictures: readonly string[]): string =>
	new Intl.ListFormat("en-GB").format(pictures);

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

/** Shown on a forward whose original has pictures that can't come along. */
export const ComposeLeftBehindAlert = ({
	pictures,
}: {
	/** In words: they have no name. */
	pictures: readonly string[];
}) => (
	<Alert
		data-testid="compose-left-behind"
		className="mx-2 my-2 w-auto *:[svg]:text-warning"
	>
		<TriangleAlert aria-hidden="true" />
		<AlertTitle>Not included: {listed(pictures)}</AlertTitle>
		<AlertDescription>
			A forward takes the text and the files along. These are not files of the
			message.
		</AlertDescription>
	</Alert>
);

/** Shown on a forward that was saved before files came along by themselves. */
export const ComposeMayMissFilesAlert = () => (
	<Alert
		data-testid="compose-may-miss-files"
		className="mx-2 my-2 w-auto *:[svg]:text-warning"
	>
		<TriangleAlert aria-hidden="true" />
		<AlertDescription className="text-foreground">
			Files and pictures of the original message only go along if they are
			attached here.
		</AlertDescription>
	</Alert>
);

/**
 * Stands above the files of a forward, which say why themselves. A refusal comes
 * while the person writes, so it takes no room above the text.
 */
export const ComposeRefusedFiles = ({
	filenames,
	onLeaveOut,
	leaveOutRef,
}: {
	filenames: readonly string[];
	onLeaveOut: () => void;
	/** The way on, so a blocked Send can put the cursor on it. */
	leaveOutRef?: Ref<HTMLButtonElement>;
}) => (
	<div
		role="status"
		data-testid="compose-refused-files"
		className="flex items-center gap-2 px-3 pt-2 text-dense"
	>
		<TriangleAlert
			className="size-4 shrink-0 text-warning"
			aria-hidden="true"
		/>
		<span className="min-w-0 flex-1 wrap-anywhere">
			{filenames.length === 1
				? `"${filenames[0]}" can't come along`
				: `${filenames.length} files can't come along`}
		</span>
		<Button
			ref={leaveOutRef}
			size="sm"
			variant="secondary"
			className="min-h-11 shrink-0 scroll-mb-20 desktop:min-h-7"
			onClick={onLeaveOut}
		>
			Go on without {filenames.length === 1 ? "it" : "them"}
		</Button>
	</div>
);
