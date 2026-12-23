/**
 * One message in the composer, from the moment it is opened. A new message gets
 * its id from its first save and a From change gives it another one, so whoever
 * asks for something holds this and reads the id when the request goes out.
 */
export interface OpenDraft {
	id: string | undefined;
	/** The account the server has it on, as far as the composer knows. */
	accountId: string | undefined;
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
	/** Another draft is open in its composer now. */
	isLeft: boolean;
	/** Sent or discarded, so nothing is saved to it any more. */
	isClosed: boolean;
}

export const newOpenDraft = (id: string | undefined): OpenDraft => ({
	id,
	accountId: undefined,
	written: undefined,
	cancelScheduled: undefined,
	writes: Promise.resolve(),
	unanswered: 0,
	isLeft: false,
	isClosed: false,
});

/** The draft's id once the writes under way are done, for whoever acts on it next. */
export const settledDraftId = (draft: OpenDraft): Promise<string | undefined> =>
	draft.writes.then(() => draft.id);
