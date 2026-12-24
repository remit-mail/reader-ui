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

export const DRAFT_GONE_TITLE = "This draft is no longer here";

/** `text` can come from the other device, so it isn't always "Your text". */
export const goneDetail = (
	subject: string,
	text: "Your text" | "The other text",
	isSaved: boolean,
): string =>
	`${quotedSubject(subject)} was moved, sent or deleted somewhere else. ${whereIs(text, isSaved)}`;

/** Nobody knew that when it was left, and the mail can have gone out. */
export const leftDraftGoneDetail = (
	subject: string,
	isSaved: boolean,
): string =>
	`${goneDetail(subject, "Your text", isSaved)} Look in Sent before you send it.`;

const DRAFT_GONE =
	"This draft is no longer here. It was moved to another account, sent or deleted somewhere else. Look in Drafts and Sent first. What you typed is not saved.";

/** In the alert that says either of the two below. */
export const KEEP_AS_NEW_DRAFT = "Keep as a new draft";

/** Said while the text is on the screen. */
export const draftGoneMessage = (isForwarding: boolean): string =>
	`${DRAFT_GONE} To go on with it, keep it as a new draft.${isForwarding ? " Its files come along." : ""}`;

/** The mail went out while somebody typed on, so only this screen has the rest. */
export const SENT_WITHOUT_LAST_CHANGES =
	"This message was sent without your last changes. They are not saved. To send them too, keep them as a new draft.";

/** After either of these, when that draft had another text as well. */
export const OTHER_IS_IN_DRAFTS = "The other text is in Drafts.";
