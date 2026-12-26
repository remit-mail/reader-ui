import { type Ref, useEffect, useId, useRef } from "react";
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

/**
 * Why a draft has two texts. `not-in-draft`: the newest one is on the screen, and
 * what was typed here isn't in it. `not-saved`: what is typed here is on the
 * screen, and the draft has newer text. `replaced`: what was typed here is in the
 * draft now, in the place of the other one.
 */
export type ComposeOtherTextReason = "not-in-draft" | "not-saved" | "replaced";

const OTHER_TEXT_MESSAGES: Record<ComposeOtherTextReason, string> = {
	"not-in-draft":
		"This draft was changed somewhere else. What you typed here isn't in it.",
	"not-saved":
		"This draft was changed somewhere else, so your text here isn't saved.",
	replaced:
		"Your text from here is in this draft now. The text from somewhere else isn't.",
};

/** The buttons of this alert are for a thumb on a phone. */
const TOUCH = "min-h-11 desktop:min-h-7";

/**
 * Stands right above Send, so it takes no room above the text. It only says that
 * there is another text. The text itself opens when it is asked for, beside the
 * draft and not in its place, so looking at it changes nothing.
 */
export const ComposeOtherTextAlert = ({
	reason,
	fields,
	text,
	onUse,
	onKeepMine,
	onDelete,
	isOpen,
	onOpenChange,
	showRef,
}: {
	reason: ComposeOtherTextReason;
	/** The label and value of each field that differs from the one on the screen. */
	fields: readonly (readonly [label: string, value: string])[];
	text: string;
	/** Puts it in the draft. What was on the screen becomes the other text. */
	onUse: () => void;
	/** Only while the text on the screen isn't saved. */
	onKeepMine?: () => void;
	/** Only for a text that is nowhere else, so the caller asks first. */
	onDelete?: () => void;
	isOpen: boolean;
	onOpenChange: (isOpen: boolean) => void;
	/** The way on, so a blocked Send can put the cursor on it. */
	showRef?: Ref<HTMLButtonElement>;
}) => {
	const textId = useId();
	const textRef = useRef<HTMLElement>(null);
	// Somebody who reads it doesn't type, so a phone puts its keyboard away.
	useEffect(() => {
		if (isOpen) textRef.current?.focus({ preventScroll: true });
	}, [isOpen]);
	const choose = (act: () => void) => () => {
		onOpenChange(false);
		act();
	};
	return (
		<Alert
			data-testid="compose-other-text"
			className="mx-2 my-2 w-auto *:[svg]:text-warning"
		>
			<TriangleAlert aria-hidden="true" />
			<div className="grid gap-2">
				<p>{OTHER_TEXT_MESSAGES[reason]}</p>
				{isOpen ? (
					<>
						<section
							ref={textRef}
							id={textId}
							aria-label="Other text"
							aria-live="off"
							// biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keyboard has to reach it
							tabIndex={0}
							className="max-h-40 overflow-y-auto whitespace-pre-wrap wrap-anywhere rounded-md border border-border px-2 py-1.5"
						>
							{fields.map(([label, value]) => (
								<p key={label} className="text-muted-foreground">
									{label}: {value || "(empty)"}
								</p>
							))}
							{text}
						</section>
						<div className="flex flex-wrap gap-2">
							<Button
								size="sm"
								variant="secondary"
								className={TOUCH}
								onClick={choose(onUse)}
							>
								Use this text
							</Button>
							{onDelete ? (
								<Button
									size="sm"
									variant="ghost"
									className={TOUCH}
									onClick={onDelete}
								>
									Delete this text
								</Button>
							) : null}
						</div>
					</>
				) : null}
				{/* Last, so a second tap doesn't land on a button that came up in its place. */}
				<div className="flex flex-wrap gap-2">
					<Button
						ref={showRef}
						size="sm"
						variant="secondary"
						className={TOUCH}
						aria-expanded={isOpen}
						aria-controls={textId}
						onClick={() => onOpenChange(!isOpen)}
					>
						{isOpen ? "Hide other text" : "Show other text"}
					</Button>
					{onKeepMine ? (
						<Button
							size="sm"
							variant="secondary"
							className={TOUCH}
							onClick={choose(onKeepMine)}
						>
							Keep mine
						</Button>
					) : null}
				</div>
			</div>
		</Alert>
	);
};

/**
 * The same alert while somebody types on a phone, where the keyboard covers the
 * other one. It takes the row of the folded header, so the text stays in place.
 * The other one is what a screen reader announces.
 */
export const ComposeNotSavedRow = ({ onShow }: { onShow: () => void }) => (
	<div
		data-testid="compose-not-saved-row"
		className="flex h-11 shrink-0 items-center gap-2 border-b border-border px-3 text-dense"
	>
		<TriangleAlert
			className="size-4 shrink-0 text-warning"
			aria-hidden="true"
		/>
		<span className="min-w-0 flex-1 leading-tight">
			Not saved: changed somewhere else
		</span>
		<Button
			size="sm"
			variant="secondary"
			className="min-h-11 shrink-0"
			onClick={onShow}
		>
			Show other text
		</Button>
	</div>
);
