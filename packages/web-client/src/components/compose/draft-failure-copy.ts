import { isChangedElsewhere } from "../../hooks/useSaveDraft";
import { mayHaveHappened, plainReason } from "../../lib/error-classifier";
import { formatErrorDetail } from "../ui/error-banners.js";
import type { ComposeMode } from "./ComposeProvider";

export const quotedSubject = (subject: string | undefined): string =>
	`"${subject || "(No subject)"}"`;

/** Nothing was written then, so this is no failure of remit. */
const reasonOf = (error: unknown): string =>
	isChangedElsewhere(error)
		? "It was changed somewhere else."
		: plainReason(error);
const mayBeDone = (error: unknown): boolean =>
	!isChangedElsewhere(error) && mayHaveHappened(error);

/** The public report says what went wrong, and never which message it was. */
export const reportedDetail = (error: unknown): string =>
	formatErrorDetail(error) ?? reasonOf(error);

/** A message whose composer was closed, or has another draft open by then. */
export interface LeftMessage {
	subject: string;
	/** Without an id it is not in Drafts, as far as the app knows. */
	hasId: boolean;
	mode: ComposeMode;
	/** Compose does nothing while a new message is open already. */
	newIsOpen: boolean;
}

const OPENS_AGAIN: Record<ComposeMode, string> = {
	new: "start a new message",
	reply: "press Reply on the same mail",
	"reply-all": "press Reply all on the same mail",
	forward: "press Forward on the same mail",
};

const opensAgain = ({ mode, newIsOpen }: LeftMessage): string =>
	mode === "new" && newIsOpen
		? "close this message and start a new one"
		: OPENS_AGAIN[mode];

/**
 * The way back to the text. A first save without an answer can have made a draft,
 * and the same text saved again makes a second one.
 */
const wayBack = (left: LeftMessage, error: unknown): string => {
	if (left.hasId) return "Open it again: your text is still there.";
	const again = opensAgain(left);
	return mayBeDone(error)
		? `Look in Drafts first. If it isn't there, ${again}: your text is still there.`
		: `To go on with your text, ${again}.`;
};

/** Every reason why an open draft was not saved leaves the person something to do. */
export const saveFailedDetail = (error: unknown): string =>
	mayHaveHappened(error)
		? `${plainReason(error)} Your text is still here. Change something to save it again.`
		: plainReason(error);

/** The question before unsaved text goes, from Discard and from Close on a phone. */
export const DISCARD_UNSAVED_QUESTION =
	"Your message has unsaved content. Are you sure you want to discard it?";

/** The question when a message closes and its save failed. */
export const closeUnsavedDetail = (error: unknown): string =>
	isChangedElsewhere(error)
		? "This draft was changed somewhere else. Keep editing to choose a text. Discard throws away what you typed here."
		: `${plainReason(error)} Keep editing, then close again to save it. Discard throws away what isn't saved.`;

export const leftSaveFailedDetail = (
	error: unknown,
	left: LeftMessage,
): string =>
	`${quotedSubject(left.subject)} ${mayBeDone(error) ? "may not have been saved" : "wasn't saved"}. ${reasonOf(error)} ${wayBack(left, error)}`;

/** The app reads the mail before it sends it again, so it can promise this. */
const NOT_TWICE = "It won't go out twice.";

export const sendFailedDetail = (error: unknown): string =>
	mayBeDone(error)
		? `${plainReason(error)} Press Send again. ${NOT_TWICE}`
		: reasonOf(error);

/** `mayBeSent` when remit can have the mail, although nobody answered the Send. */
export const leftSendFailedDetail = (
	error: unknown,
	left: LeftMessage,
	mayBeSent: boolean,
): string => {
	const subject = quotedSubject(left.subject);
	if (mayBeSent)
		return `${subject} may not have been sent. ${reasonOf(error)} Open it again and press Send. ${NOT_TWICE}`;
	return `${subject} wasn't sent. ${reasonOf(error)} ${wayBack(left, error)}`;
};

/** The message was closed while it was being sent, after somebody typed on. */
export const sentWithoutDetail = (left: LeftMessage): string =>
	`${quotedSubject(left.subject)} went out without them. To go on with your text, ${opensAgain(left)}.`;

/** The mail went out, and a text that was typed for it was still kept apart. */
export const sentWithoutOtherDetail = (left: LeftMessage): string =>
	`${quotedSubject(left.subject)} went out without it. To go on with that text, ${opensAgain(left)}.`;

/** The draft of that text was gone by the time somebody came back to it. */
export const goneWithoutOtherDetail = (left: LeftMessage): string =>
	`${quotedSubject(left.subject)} was moved, sent or deleted somewhere else. To go on with the other text, ${opensAgain(left)}.`;

/** The same for the text that was on the screen when somebody left it. */
export const goneWithoutTextDetail = (left: LeftMessage): string =>
	`${quotedSubject(left.subject)} was moved, sent or deleted somewhere else. To go on with your text, ${opensAgain(left)}.`;

/** It was left before anybody knew. The mail can have gone out: a Send can have lost its answer. */
export const leftDraftGoneDetail = (left: LeftMessage): string =>
	`${quotedSubject(left.subject)} was already sent, deleted or moved to another account. Look in Sent and Drafts before you write it again. To go on with your text, ${opensAgain(left)}.`;

const DRAFT_GONE =
	"This draft is no longer here. It was moved to another account, sent or deleted somewhere else. What you typed is still below, but it is not saved. Look in Drafts and Sent first.";

/** Said while the text is on the screen. It is a new message once somebody leaves it. */
export const draftGoneMessage = (
	mode: ComposeMode,
	isForwarding: boolean,
): string =>
	`${DRAFT_GONE} To go on with this text, close this message and ${OPENS_AGAIN[mode]}.${isForwarding ? " Its files come along." : ""}`;

/** The mail went out while somebody typed on, so only this screen has the rest. */
export const sentWithoutLastChangesMessage = (mode: ComposeMode): string =>
	`This message was sent without your last changes. They are still below, but they are not saved. To send them too, close this message and ${OPENS_AGAIN[mode]}.`;

/** After either of these, when another text of that draft waits as well. */
export const OTHER_COMES_BACK =
	"The other text comes back when you do that again.";
