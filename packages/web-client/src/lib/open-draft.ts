import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import { v4 as uuidv4 } from "uuid";
import type { DraftData } from "../hooks/useSaveDraft";
import type { ComposeAttachmentController } from "./compose-attachment-controller";
import type { OtherText } from "./draft-text";
import { readTakenOut } from "./taken-out";

/**
 * One message in the composer, from the moment it is opened. A new message gets
 * its id from its first save and a From change gives it another one, so whoever
 * asks for something holds this and reads the id when the request goes out.
 *
 * Whoever opens a message that still has something under way goes on with the
 * same object, so there is one truth about whether it is being saved or sent.
 */
export interface OpenDraft {
	id: string | undefined;
	/**
	 * Goes along with each try of its first save, so remit makes one draft of them.
	 * It is kept with the text until there is an answer.
	 */
	draftKey: string;
	/** The account the server has it on, as far as the composer knows. */
	accountId: string | undefined;
	/**
	 * When it was made, once a From change got no answer. Remit can have given it
	 * another id by then, and that time is what stays the same.
	 */
	madeAt: number | undefined;
	/** What remit last said about it here. */
	status: RemitImapOutboxMessageResponse["status"] | undefined;
	/**
	 * What the last write carries, from the moment it is scheduled. The composer
	 * asks for a save on every render that may hold an edit, and the same content
	 * again is none. A write that was dropped or failed leaves nothing here.
	 */
	written: string | undefined;
	/** Drops the write that waits out the debounce. */
	cancelScheduled: (() => void) | undefined;
	/**
	 * Done once every write that was asked for has its answer. A draft takes one
	 * write at a time: overlapping ones settle in whatever order the network
	 * gives them, so an older body can land last, and two of them racing while
	 * the draft has no id yet each create one.
	 */
	writes: Promise<void>;
	/** The writes that were asked for and have no answer yet. */
	unanswered: number;
	/**
	 * Done once no file is on its way to the id the draft has. Another account
	 * gives it another id, so that write waits for this. A file starts only once
	 * `writes` is done, so the two never wait for each other.
	 */
	files: Promise<unknown>;
	/**
	 * The uploads and removals that were asked for here and are not done. They go on
	 * when its composer is closed, and whoever opens it meanwhile goes on with them.
	 */
	fileChanges: number;
	/** Where this tab keeps its text until the server has it. */
	keptUnder: string | undefined;
	/** From then on, any other text that waits is another message's. */
	hasLookedForText: boolean;
	/** What the last Send carries. */
	sent: string | undefined;
	/** What was typed after it, as a new message has it. */
	typedSince: string | undefined;
	/** The same with the quote, as it is kept for when that Send fails. */
	typedWhole: string | undefined;
	/** What was on the screen when it was left, as a new message has it. */
	leftWith: DraftData | undefined;
	/** A Send went out and remit didn't say no, so it may have the mail. */
	mayBeSent: boolean;
	isBeingSent: boolean;
	/** The parts of the original that the person took out of a forward. They stay out. */
	takenOut: Set<string>;
	/** How many composers have it on screen. */
	shownIn: number;
	/** A composer has its text in the fields. One that is still reading it doesn't. */
	isFilled: boolean;
	/**
	 * Where its composer has it open, and the files there. On the other side of
	 * 1024 pixels another composer opens at the same address and goes on with them.
	 */
	openAt: { place: string; files: ComposeAttachmentController } | undefined;
	/** Its composer was closed, or has another draft open now. */
	isLeft: boolean;
	/** Sent or discarded, so nothing is saved to it any more. */
	isClosed: boolean;
	/** The server no longer has it: moved, sent or deleted somewhere else. */
	isGone: boolean;
	/**
	 * The texts remit can have that came from here: the last one it gave or took,
	 * and each one sent since without an answer. Any other text was typed
	 * somewhere else.
	 */
	known: string[];
	/**
	 * Goes up when a text from somewhere else takes the place of the one here. A
	 * save or a Send from before that has the text that was put aside, so it
	 * doesn't go on.
	 */
	turn: number;
	/** What remit has when that is such a text, so nothing here is saved over it. */
	newer: RemitImapOutboxMessageResponse | undefined;
	/** Texts of this draft that are not in it. The last one is offered first. */
	others: readonly OtherText[];
}

const opened = new Set<OpenDraft>();

export const newOpenDraft = (id: string | undefined): OpenDraft => {
	const draft: OpenDraft = {
		id,
		draftKey: uuidv4(),
		accountId: undefined,
		madeAt: undefined,
		status: undefined,
		written: undefined,
		cancelScheduled: undefined,
		writes: Promise.resolve(),
		unanswered: 0,
		files: Promise.resolve(),
		fileChanges: 0,
		keptUnder: undefined,
		hasLookedForText: false,
		sent: undefined,
		typedSince: undefined,
		typedWhole: undefined,
		leftWith: undefined,
		mayBeSent: false,
		isBeingSent: false,
		takenOut: new Set(readTakenOut(id)),
		shownIn: 0,
		isFilled: false,
		openAt: undefined,
		isLeft: false,
		isClosed: false,
		isGone: false,
		known: [],
		turn: 0,
		newer: undefined,
		others: [],
	};
	opened.add(draft);
	return draft;
};

const watchers = new Set<() => void>();

/** Calls back when something about a draft changes that a composer shows. */
export const watchOpenDrafts = (onChange: () => void): (() => void) => {
	watchers.add(onChange);
	return () => {
		watchers.delete(onChange);
	};
};

export const tellWatchers = (): void => {
	for (const onChange of watchers) onChange();
};

export const updateOpenDraft = (
	draft: OpenDraft,
	change: Partial<
		Pick<OpenDraft, "isBeingSent" | "isClosed" | "isGone" | "newer" | "others">
	>,
): void => {
	Object.assign(draft, change);
	tellWatchers();
};

export const isBeingSaved = (draft: OpenDraft): boolean =>
	draft.unanswered > 0 || draft.cancelScheduled !== undefined;

export const openedDrafts = (
	isWanted: (draft: OpenDraft) => boolean,
): OpenDraft[] => [...opened].filter(isWanted);

/**
 * The draft that another composer in this page still has something under way for.
 * Whoever opens the same one goes on with it: a second object would save the
 * same message twice, or would not know that it may have been sent.
 */
export const draftUnderWay = (
	isWanted: (draft: OpenDraft) => boolean,
): OpenDraft | undefined => {
	for (const draft of opened) {
		const isUnderWay =
			!draft.isClosed &&
			(isBeingSaved(draft) ||
				draft.isBeingSent ||
				draft.mayBeSent ||
				draft.fileChanges > 0);
		if (isUnderWay && isWanted(draft)) return draft;
		if (!isUnderWay && (draft.isLeft || draft.isClosed)) opened.delete(draft);
	}
	return undefined;
};

/** The draft's id once the writes under way are done, for whoever acts on it next. */
export const settledDraftId = (draft: OpenDraft): Promise<string | undefined> =>
	draft.writes.then(() => draft.id);

/** Has the draft's next write wait for a request that needs the id it has now. */
export const holdWrites = (
	draft: OpenDraft,
	request: Promise<unknown>,
): void => {
	draft.writes = Promise.allSettled([draft.writes, request]).then(
		() => undefined,
	);
};
