import {
	outboxDetailOperationsGetOutboxMessageOptions,
	outboxDetailOperationsUpdateOutboxMessageMutation,
	outboxOperationsCreateOutboxMessageMutation,
	outboxOperationsListOutboxMessagesOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import type { ComposeSaveState } from "@remit/ui";
import {
	type QueryClient,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { getErrorStatus, isNotFound } from "../lib/error-classifier";
import { registerUpdateBlocker } from "../lib/pwa-update";
import { sessionStore } from "../lib/session-storage";

export type ImmediateSave =
	| ({ outcome: "saved" } & SavedDraft)
	| { outcome: "failed"; error: unknown };

/**
 * An update without a field leaves that field as the server has it, so a field
 * that was emptied goes out as `[]` or `""`.
 */
export interface DraftData {
	accountId: string;
	toAddresses: string[];
	ccAddresses: string[];
	bccAddresses: string[];
	subject: string;
	textBody?: string;
	htmlBody?: string;
	inReplyTo?: string;
	references?: string[];
}

/** What the reader typed and chose: kept across a session renewal, nothing else. */
export type UnsavedEdits = Pick<
	DraftData,
	| "accountId"
	| "toAddresses"
	| "ccAddresses"
	| "bccAddresses"
	| "subject"
	| "textBody"
	| "htmlBody"
>;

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
	/** The writes that were asked for and have no answer yet. */
	unanswered: number;
	/** Another draft is open in its composer now. */
	isLeft: boolean;
	/** Sent or discarded, so nothing is saved to it any more. */
	isClosed: boolean;
}

const newOpenDraft = (id: string | undefined): OpenDraft => ({
	id,
	accountId: undefined,
	written: undefined,
	cancelScheduled: undefined,
	unanswered: 0,
	isLeft: false,
	isClosed: false,
});

const UNSAVED = "remit:unsaved-draft:";
const composerPath = () => `${location.pathname}${location.search}`;
/** Kept per draft, so one draft's edits never land under another's address. */
const unsavedKey = (draft: string | undefined): string =>
	`${UNSAVED}${draft ?? composerPath()}`;

/** Drops the kept copy once it is saved, also when the draft has another id by then. */
type Acknowledge = (draft: string) => void;

/**
 * Which new message a copy under a composer path is of. The next new message
 * has the same path, and starts empty while the one before is still being saved.
 */
const keptNewMessages = new Map<string, OpenDraft>();
const isLeftWhileSaved = (draft: OpenDraft | undefined): boolean =>
	!!draft?.isLeft &&
	(draft.unanswered > 0 || draft.cancelScheduled !== undefined);

interface Kept {
	partitionKey: string;
	edits: UnsavedEdits;
}

/**
 * Kept in this tab, under its draft or this composer path, from the moment a save is issued
 * until the server acknowledges it. A refused save can renew the session by
 * leaving the document; the renewal returns to this path, and the edits come
 * back only under the same verified partition.
 */
const keepUnsavedEdits = (
	key: string,
	partitionKey: string,
	edits: UnsavedEdits,
): Acknowledge | undefined => {
	const store = sessionStore();
	if (!store) return;
	const value = JSON.stringify({ partitionKey, edits } satisfies Kept);
	// An older copy would come back over the draft this save writes.
	store.removeItem(key);
	try {
		store.setItem(key, value);
	} catch (error) {
		// A draft with its quote can be larger than a tab may keep. The save goes on.
		if ((error as Error).name === "QuotaExceededError") return;
		throw error;
	}
	return (draft) => {
		for (const held of [key, unsavedKey(draft)])
			if (store.getItem(held) === value) store.removeItem(held);
	};
};

/**
 * Text typed while a draft moved goes to its new id. Only from an id: an address
 * can be another composer's by the time a first save is answered.
 */
const moveUnsavedEdits = (from: string, to: string): void => {
	const store = sessionStore();
	const value = store?.getItem(unsavedKey(from));
	if (!store || !value) return;
	store.removeItem(unsavedKey(from));
	store.setItem(unsavedKey(to), value);
};

export const hasUnsavedEdits = (draft: string | undefined): boolean =>
	!!sessionStore()?.getItem(unsavedKey(draft));

/** This draft's kept edits under the verified partition; another identity's are discarded. */
export const takeUnsavedEdits = (
	partitionKey: string | null | undefined,
	draft: string | undefined,
): UnsavedEdits | undefined => {
	if (!partitionKey) return;
	const store = sessionStore();
	const key = unsavedKey(draft);
	if (!draft && isLeftWhileSaved(keptNewMessages.get(key))) return;
	const raw = store?.getItem(key);
	if (!raw) return undefined;
	const kept: Kept = JSON.parse(raw);
	if (kept.partitionKey === partitionKey) return kept.edits;
	store?.removeItem(key);
	return undefined;
};

/** The reader threw this draft away, so its kept edits must not come back. */
export const dropUnsavedEdits = (draft: string | undefined): void =>
	sessionStore()?.removeItem(unsavedKey(draft));

interface UseSaveDraftOptions {
	partitionKey?: string | null;
	outboxMessageId?: string;
	onDraftCreated: (id: string) => void;
	/** Runs before the next write starts, so that write goes to the right draft. */
	onDraftSaved: (saved: SavedDraft) => void;
}

export interface SavedDraft {
	draft: RemitImapOutboxMessageResponse;
	/** The account in From when the save went out. */
	chosenAccountId: string;
	/** Why the server kept the draft on its own account, when it said so. */
	refusal?: unknown;
}

/** The answers that can be about the account in From instead of the draft. */
const mayRefuseAccount = (error: unknown): boolean =>
	[403, 404, 409].includes(getErrorStatus(error) ?? 0);

/**
 * A write makes the copy that was read out of date, and a composer opens the
 * draft from that copy. Without one it reads the draft from the server. A read
 * that is under way starts again, because something is waiting for its answer.
 */
export const forgetDraftCopy = (
	queryClient: QueryClient,
	outboxMessageId: string,
): void => {
	const copy = queryClient.getQueryCache().find({
		queryKey: outboxDetailOperationsGetOutboxMessageOptions({
			path: { outboxMessageId },
		}).queryKey,
	});
	if (!copy) return;
	const isBeingRead = copy.state.fetchStatus !== "idle";
	copy.reset();
	// Whoever waits for the read gets its failure from the copy.
	if (isBeingRead) copy.fetch().catch(() => undefined);
};

/**
 * A draft with no To address yet has nothing the create endpoint will accept —
 * `CreateOutboxMessageInput.toAddresses` carries `@minItems(1)`, so the request
 * comes back 400. Cc and Bcc do not stand in for it; the constraint names
 * `toAddresses` and nothing else. Forward opens in exactly that state, with a
 * subject and a quote and no address, and it is a normal place to be while
 * writing rather than a failure to report. The update endpoint has no such
 * constraint, so only a draft that does not exist yet is held back.
 *
 * The send guard in `outbox-queue.ts` counts Cc and Bcc, and is right to: a
 * Bcc-only envelope is real mail. It answers a different question — whether
 * this message has anywhere to go — from this one, which is only whether the
 * create schema will take it.
 */
const nothingToCreateYet = (
	targetId: string | undefined,
	data: DraftData,
): boolean => targetId === undefined && data.toAddresses.length === 0;

/**
 * Held back, and naming what is actually missing. "A recipient" was a lie to
 * anyone who had filled in Cc: they had one, and were being told to add what
 * they could see on screen.
 *
 * Module scope, not a literal built in the render: this is set from inside the
 * autosave effect, and a fresh object each time would be a new state on every
 * render with the effect re-running on each of them.
 */
const NOT_SAVED_WITHOUT_A_TO_ADDRESS: ComposeSaveState = {
	status: "unsaved",
	reason: "Not saved — add a To address to keep this draft.",
};

const IDLE: ComposeSaveState = { status: "idle" };
const SAVING: ComposeSaveState = { status: "saving" };
const SAVED: ComposeSaveState = { status: "saved" };
const SAVE_FAILED: ComposeSaveState = { status: "error" };

const settled = (promise: Promise<unknown>): Promise<void> =>
	promise.then(
		() => undefined,
		() => undefined,
	);

export const useSaveDraft = ({
	partitionKey,
	outboxMessageId,
	onDraftCreated,
	onDraftSaved,
}: UseSaveDraftOptions) => {
	const [saveState, setSaveState] = useState<ComposeSaveState>(IDLE);
	const [saveError, setSaveError] = useState<unknown>(null);
	// The draft the server no longer has under this id: moved to another account,
	// sent or deleted from somewhere else while it was open here.
	const [goneDraftId, setGoneDraftId] = useState<string>();
	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	const onDraftCreatedRef = useRef(onDraftCreated);
	onDraftCreatedRef.current = onDraftCreated;
	const onDraftSavedRef = useRef(onDraftSaved);
	onDraftSavedRef.current = onDraftSaved;
	const cancelScheduledSave = useCallback((draft: OpenDraft) => {
		draft.cancelScheduled?.();
		draft.cancelScheduled = undefined;
		draft.written = undefined;
	}, []);
	const queryClient = useQueryClient();

	// The prop is another draft than the open one, except when it is the id that
	// a save just gave this one coming back through the address.
	const propIdRef = useRef(outboxMessageId);
	const [firstDraft] = useState(() => newOpenDraft(outboxMessageId));
	const openDraftRef = useRef(firstDraft);
	/** Every draft that was open here: one that is opened again can still be saving. */
	const draftsRef = useRef([firstDraft]);
	if (propIdRef.current !== outboxMessageId) {
		propIdRef.current = outboxMessageId;
		if (openDraftRef.current.id !== outboxMessageId) {
			const known = draftsRef.current.find(
				(draft) =>
					draft.id !== undefined &&
					draft.id === outboxMessageId &&
					!draft.isClosed,
			);
			openDraftRef.current.isLeft = true;
			const next = known ?? newOpenDraft(outboxMessageId);
			// What is read from the server now can differ from what was written here.
			next.written = undefined;
			next.isLeft = false;
			if (!known) draftsRef.current.push(next);
			openDraftRef.current = next;
			setSaveError(null);
			setSaveState(IDLE);
		}
	}
	const openDraft = openDraftRef.current;
	const isOpen = useCallback(
		(draft: OpenDraft) => mounted.current && openDraftRef.current === draft,
		[],
	);
	/** The state beside Send is about the draft on screen. */
	const showSaveState = useCallback(
		(draft: OpenDraft, state: ComposeSaveState) => {
			if (openDraftRef.current === draft) setSaveState(state);
		},
		[],
	);

	const createMutation = useMutation({
		...outboxOperationsCreateOutboxMessageMutation(),
	});
	const updateMutation = useMutation({
		...outboxDetailOperationsUpdateOutboxMessageMutation(),
	});

	const stash = useCallback(
		(draft: OpenDraft, data: DraftData) => {
			if (!partitionKey) return;
			const key = unsavedKey(draft.id);
			if (!draft.id) {
				// The copy of a message that is still being saved stays, in case that
				// save fails. This one is saved all the same.
				if (isLeftWhileSaved(keptNewMessages.get(key))) return;
				keptNewMessages.set(key, draft);
			}
			const {
				accountId,
				toAddresses,
				ccAddresses,
				bccAddresses,
				subject,
				textBody,
				htmlBody,
			} = data;
			return keepUnsavedEdits(key, partitionKey, {
				accountId,
				toAddresses,
				ccAddresses,
				bccAddresses,
				subject,
				textBody,
				htmlBody,
			});
		},
		[partitionKey],
	);

	// Edits are kept in this tab under a tenant and a draft, so the same text under
	// another one is still to be saved.
	const contentOf = useCallback(
		(draft: OpenDraft, data: DraftData) =>
			JSON.stringify([partitionKey ?? null, draft.id ?? null, data]),
		[partitionKey],
	);

	/** The first save gives the draft its id, and a From change a new one. */
	const adoptId = useCallback(
		(draft: OpenDraft, outboxMessageId: string, data: DraftData) => {
			if (draft.id === outboxMessageId) return;
			// Text typed since asks for a save again once the id arrives. Where its
			// first write is queued already, the same text goes out twice, which does
			// no harm.
			const isNewest = draft.written === contentOf(draft, data);
			draft.id = outboxMessageId;
			if (isNewest) draft.written = contentOf(draft, data);
			// Persist after close, but do not navigate back into the closed form.
			if (isOpen(draft) && !draft.isClosed)
				onDraftCreatedRef.current(outboxMessageId);
		},
		[contentOf, isOpen],
	);

	const readListAgain = useCallback(
		() =>
			queryClient.invalidateQueries({
				queryKey: outboxOperationsListOutboxMessagesOptions().queryKey,
			}),
		[queryClient],
	);

	const executeSave = useCallback(
		async (
			target: OpenDraft,
			data: DraftData,
			acknowledge?: Acknowledge,
		): Promise<SavedDraft> => {
			showSaveState(target, SAVING);
			setSaveError(null);
			const targetId = target.id;
			if (targetId) {
				const update = (accountId?: string) =>
					updateMutation.mutateAsync({
						path: { outboxMessageId: targetId },
						body: {
							accountId,
							toAddresses: data.toAddresses,
							ccAddresses: data.ccAddresses,
							bccAddresses: data.bccAddresses,
							subject: data.subject,
							textBody: data.textBody,
							htmlBody: data.htmlBody,
							inReplyTo: data.inReplyTo,
							references: data.references,
						},
					});
				// A refused From refuses the whole save, and what was typed is worth
				// keeping under the account the draft has.
				let refusal: unknown;
				const changesFrom = data.accountId !== target.accountId;
				const draft = await update(changesFrom ? data.accountId : undefined)
					.catch((error: unknown) => {
						if (!changesFrom || !mayRefuseAccount(error)) throw error;
						refusal = error;
						return update();
					})
					.catch((error: unknown) => {
						if (isNotFound(error)) setGoneDraftId(targetId);
						throw error;
					});
				forgetDraftCopy(queryClient, targetId);
				acknowledge?.(draft.outboxMessageId);
				showSaveState(target, SAVED);
				// Also when the composer is on another draft by now.
				if (draft.outboxMessageId !== targetId) {
					moveUnsavedEdits(targetId, draft.outboxMessageId);
					readListAgain();
				}
				const saved = { draft, chosenAccountId: data.accountId, refusal };
				target.accountId = draft.accountId;
				adoptId(target, draft.outboxMessageId, data);
				if (openDraftRef.current === target) onDraftSavedRef.current(saved);
				return saved;
			}

			const result = await createMutation.mutateAsync({
				body: {
					...data,
					sendImmediately: false,
				},
			});
			acknowledge?.(result.outboxMessageId);
			target.accountId = result.accountId;
			adoptId(target, result.outboxMessageId, data);
			readListAgain();
			const saved = { draft: result, chosenAccountId: data.accountId };
			if (openDraftRef.current === target) onDraftSavedRef.current(saved);
			showSaveState(target, SAVED);
			return saved;
		},
		[
			createMutation.mutateAsync,
			updateMutation.mutateAsync,
			adoptId,
			readListAgain,
			showSaveState,
			queryClient,
		],
	);

	// One entry takes one write at a time. Overlapping writes settle in whatever
	// order the network gives them, so an older body can land last — and two of
	// them racing while the draft has no id yet each create one.
	const writesRef = useRef<Promise<void>>(Promise.resolve());
	const enqueueSave = useCallback(
		(draft: OpenDraft, data: DraftData, acknowledge?: Acknowledge) => {
			const release = registerUpdateBlocker(() => true);
			const { written } = draft;
			draft.unanswered += 1;
			const write = writesRef.current
				.then(() => executeSave(draft, data, acknowledge))
				.catch((error: unknown) => {
					if (draft.written === written) draft.written = undefined;
					throw error;
				})
				.finally(() => {
					draft.unanswered -= 1;
					release();
				});
			writesRef.current = settled(write);
			return write;
		},
		[executeSave],
	);

	const saveDraft = useCallback(
		(data: DraftData) => {
			const draft = openDraftRef.current;
			const content = contentOf(draft, data);
			if (draft.written === content) return;
			cancelScheduledSave(draft);
			// Sent or discarded: a copy kept in this tab would come back as unsaved.
			if (draft.isClosed) return;
			// Said now rather than two seconds from now: the composer is holding
			// text nothing is going to persist, and the moment it starts holding it
			// is the moment the user has to be able to see that.
			if (nothingToCreateYet(draft.id, data)) {
				setSaveState(NOT_SAVED_WITHOUT_A_TO_ADDRESS);
				return;
			}
			// The sentence goes the moment its reason does, rather than standing
			// for the two seconds until the write it is no longer true about
			// lands. Only that sentence is cleared: a "Draft saved" from the
			// previous write is still the truth about this document.
			setSaveState((current) =>
				current.status === "unsaved" ? IDLE : current,
			);
			draft.written = content;
			const acknowledge = stash(draft, data);
			const release = registerUpdateBlocker(() => true);
			// It can outlive the composer, and the draft being the open one.
			const timer = setTimeout(() => {
				draft.cancelScheduled = undefined;
				const saving = enqueueSave(draft, data, acknowledge);
				release();
				saving.catch((error: unknown) => {
					setSaveError(error);
					showSaveState(draft, SAVE_FAILED);
				});
			}, 2000);
			draft.cancelScheduled = () => {
				clearTimeout(timer);
				release();
			};
		},
		[enqueueSave, cancelScheduledSave, contentOf, stash, showSaveState],
	);

	// Whoever asks for this is acting on the draft right now and owns the
	// outcome, so the failure is returned rather than thrown and `saveError` is
	// left alone — the caller's own message is the accurate one, and setting
	// `saveError` would raise a second "Couldn't save draft" banner beside it.
	const saveImmediately = useCallback(
		(data: DraftData): Promise<ImmediateSave> => {
			const draft = openDraftRef.current;
			cancelScheduledSave(draft);
			draft.written = contentOf(draft, data);
			return enqueueSave(draft, data, stash(draft, data))
				.then((saved): ImmediateSave => ({ outcome: "saved", ...saved }))
				.catch((error: unknown): ImmediateSave => {
					showSaveState(draft, SAVE_FAILED);
					return { outcome: "failed", error };
				});
		},
		[enqueueSave, cancelScheduledSave, contentOf, stash, showSaveState],
	);

	/** The draft's id once the writes under way are done, for whoever acts on it next. */
	const settledDraftId = useCallback(
		(draft: OpenDraft): Promise<string | undefined> =>
			writesRef.current.then(() => draft.id),
		[],
	);

	// Sending and discarding both take the entry out of draft, and the compose
	// effect that schedules autosaves re-runs on every mutation settling — so
	// dropping the pending timer alone leaves the next render free to schedule
	// another write against an entry the server will refuse (#604).
	const closeDraft = useCallback(
		(draft: OpenDraft) => {
			cancelScheduledSave(draft);
			draft.isClosed = true;
		},
		[cancelScheduledSave],
	);

	const keepEdits = useCallback(
		(data: DraftData) => {
			stash(openDraftRef.current, data);
		},
		[stash],
	);

	return {
		saveState,
		saveError,
		saveDraft,
		saveImmediately,
		settledDraftId,
		openDraft,
		isOpen,
		closeDraft,
		draftIsGone:
			outboxMessageId !== undefined && goneDraftId === outboxMessageId,
		markDraftGone: setGoneDraftId,
		keepEdits,
	};
};
