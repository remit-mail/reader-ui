import { isChangedElsewhere } from "../../hooks/useSaveDraft";
import { mayHaveHappened, plainReason } from "../../lib/error-classifier";
import { formatErrorDetail } from "../ui/error-banners.js";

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
	/** Without an id only this tab has it, as far as the app knows. */
	hasId: boolean;
}

/** Drafts lists a text that isn't saved, and only in this tab. */
const FROM_DRAFTS = "Open it from Drafts in this tab.";

const wayBack = ({ hasId }: LeftMessage): string =>
	hasId ? "Open it again: your text is still there." : FROM_DRAFTS;

/**
 * Every reason why an open draft was not saved leaves the person something to do.
 * The notice stays when the message is left, so it says where the text is then.
 */
export const saveFailedDetail = (error: unknown): string =>
	mayHaveHappened(error)
		? `${plainReason(error)} Your text is still in this tab. Change something to save it again, or open it from Drafts.`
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
	`${quotedSubject(left.subject)} ${mayBeDone(error) ? "may not have been saved" : "wasn't saved"}. ${reasonOf(error)} ${wayBack(left)}`;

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
	return `${subject} wasn't sent. ${reasonOf(error)} ${wayBack(left)}`;
};

const whereIs = (text: string, isSaved: boolean): string =>
	isSaved ? `${text} is in Drafts.` : `${text} isn't saved yet. ${FROM_DRAFTS}`;

/** The mail went out, and `what` was typed for it: "them" or "it". */
export const sentWithoutDetail = (
	subject: string,
	what: "them" | "it",
	isSaved: boolean,
): string =>
	`${quotedSubject(subject)} went out without ${what}. ${whereIs("Your text", isSaved)}`;

const wasGone = (subject: string): string =>
	`${quotedSubject(subject)} was moved, sent or deleted somewhere else.`;

/** Where the text is comes first: the draft it was in is no news in Drafts. */
export const goneTitle = (
	text: "Your text" | "The other text",
	isSaved: boolean,
): string => (isSaved ? `${text} is a new draft` : `${text} isn't saved yet`);

/** For somebody who didn't see the alert that says so. */
export const goneDetail = (subject: string, isSaved: boolean): string =>
	`${wasGone(subject)}${isSaved ? "" : ` ${FROM_DRAFTS}`}`;

/** The alert said the rest. */
export const openFromDrafts = (subject: string): string =>
	`Open ${quotedSubject(subject)} from Drafts in this tab.`;

/** A mail that is on its way or failed is in the Outbox. */
const LOOK_FIRST = "Look in the Outbox and Sent before you send it.";

/** Nobody knew that when it was left, and the mail can have gone out. */
export const leftDraftGoneDetail = (
	subject: string,
	isSaved: boolean,
): string => `${goneDetail(subject, isSaved)} ${LOOK_FIRST}`;

/** The same after a Send. The title is about that, so this says where the text is. */
export const leftSendGoneDetail = (subject: string, isSaved: boolean): string =>
	`${wasGone(subject)} ${whereIs("Your text", isSaved)} ${LOOK_FIRST}`;

const DRAFT_GONE = `This draft was moved, sent or deleted somewhere else. What you typed goes to Drafts when you leave. ${LOOK_FIRST}`;

/** In the alert that says either of the two below. */
export const KEEP_AS_NEW_DRAFT = "Keep as a new draft";

/** Said while the text is on the screen. */
export const draftGoneMessage = (isForwarding: boolean): string =>
	`${DRAFT_GONE}${isForwarding ? " Its files come along." : ""}`;

/** The mail went out while somebody typed on, so only this screen has the rest. */
export const SENT_WITHOUT_LAST_CHANGES =
	"This message was sent without your last changes. They go to Drafts when you leave.";

/** After either of these, when that draft had another text as well. */
export const OTHER_IS_IN_DRAFTS = "The other text is in Drafts.";
