import {
	outboxDetailOperationsGetOutboxMessageOptions,
	outboxDetailOperationsUpdateOutboxMessageMutation,
	outboxOperationsCreateOutboxMessageMutation,
	outboxOperationsListOutboxMessagesOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { ComposeSaveState } from "@remit/ui";
import {
	type QueryClient,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { isNotFound } from "../lib/error-classifier";
import { registerUpdateBlocker } from "../lib/pwa-update";
import { sessionStore } from "../lib/session-storage";

export type ImmediateSave =
	| { outcome: "saved"; outboxMessageId: string }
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

/** What the reader typed: kept across a session renewal, nothing else. */
export type UnsavedEdits = Pick<
	DraftData,
	| "toAddresses"
	| "ccAddresses"
	| "bccAddresses"
	| "subject"
	| "textBody"
	| "htmlBody"
>;

const UNSAVED = "remit:unsaved-draft:";
const composerPath = () => `${location.pathname}${location.search}`;
/** Kept per draft, so one draft's edits never land under another's address. */
const unsavedKey = (draft: string | undefined): string =>
	`${UNSAVED}${draft ?? composerPath()}`;

interface Kept {
	partitionKey: string;
	edits: UnsavedEdits;
}

/**
 * Kept in this tab, under this composer path, from the moment a save is issued
 * until the server acknowledges it. A refused save can renew the session by
 * leaving the document; the renewal returns to this path, and the edits come
 * back only under the same verified partition.
 */
const keepUnsavedEdits = (
	key: string,
	partitionKey: string,
	edits: UnsavedEdits,
): (() => void) | undefined => {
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
	return () => {
		if (store.getItem(key) === value) store.removeItem(key);
	};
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
}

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
	/**
	 * What the last write carries, from the moment it is scheduled. The composer
	 * asks for a save on every render that may hold an edit, and the same content
	 * again is none. A write that was dropped or failed leaves nothing here.
	 */
	const writtenRef = useRef<string | undefined>(undefined);
	// Debounced saves can outlive a closed composer.
	const cancelPending = useRef<(() => void) | undefined>(undefined);
	const scheduledBlocker = useRef<(() => void) | undefined>(undefined);
	const cancelScheduledSave = useCallback(() => {
		cancelPending.current?.();
		cancelPending.current = undefined;
		scheduledBlocker.current?.();
		scheduledBlocker.current = undefined;
		writtenRef.current = undefined;
	}, []);
	const closedIdsRef = useRef<Set<string | undefined>>(new Set());
	const queryClient = useQueryClient();

	// The entry a save writes to. That is the prop, except between a save
	// creating the draft and the id arriving back as the prop — reading the prop
	// in that window creates the same draft a second time and strands one of the
	// two in the outbox.
	const propIdRef = useRef(outboxMessageId);
	const targetIdRef = useRef(outboxMessageId);
	if (propIdRef.current !== outboxMessageId) {
		// A write waiting out the debounce holds the document that has just been
		// left, aimed at whatever entry is current when it fires. Leaving one is
		// therefore dropping it: otherwise it lands on the next draft, or — with
		// no entry to land on at all — creates one holding the last message's
		// content, which is what a second Compose press used to do.
		//
		// Adoption is the exception, as it is everywhere: the id arriving is this
		// session's own draft coming back, and a save scheduled while it was in
		// flight is still the right content for it.
		const leavingADocument = propIdRef.current !== undefined;
		propIdRef.current = outboxMessageId;
		targetIdRef.current = outboxMessageId;
		if (leavingADocument) {
			cancelScheduledSave();
			setSaveError(null);
		}
	}

	const createMutation = useMutation({
		...outboxOperationsCreateOutboxMessageMutation(),
	});
	const updateMutation = useMutation({
		...outboxDetailOperationsUpdateOutboxMessageMutation(),
		onError: (error, { path }) => {
			if (isNotFound(error)) setGoneDraftId(path.outboxMessageId);
		},
	});

	const stash = useCallback(
		(data: DraftData) => {
			if (!partitionKey) return;
			const key = unsavedKey(targetIdRef.current);
			const {
				toAddresses,
				ccAddresses,
				bccAddresses,
				subject,
				textBody,
				htmlBody,
			} = data;
			return keepUnsavedEdits(key, partitionKey, {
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
		(data: DraftData) =>
			JSON.stringify([partitionKey ?? null, targetIdRef.current ?? null, data]),
		[partitionKey],
	);

	const executeSave = useCallback(
		async (data: DraftData, acknowledge?: () => void) => {
			setSaveState(SAVING);
			setSaveError(null);
			const targetId = targetIdRef.current;
			if (targetId) {
				const result = await updateMutation.mutateAsync({
					path: { outboxMessageId: targetId },
					body: {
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
				forgetDraftCopy(queryClient, targetId);
				acknowledge?.();
				setSaveState(SAVED);
				return result;
			}

			const result = await createMutation.mutateAsync({
				body: {
					...data,
					sendImmediately: false,
				},
			});
			acknowledge?.();
			// Text typed since is kept under the address, and the save it asks for
			// once the id arrives moves it to the draft. Where its first write is
			// queued already, the same text goes out twice, which does no harm.
			const isNewest = writtenRef.current === contentOf(data);
			targetIdRef.current = result.outboxMessageId;
			if (isNewest) writtenRef.current = contentOf(data);
			// Persist after close, but do not navigate back into the closed form.
			if (mounted.current) onDraftCreatedRef.current(result.outboxMessageId);
			setSaveState(SAVED);
			queryClient.invalidateQueries({
				queryKey: outboxOperationsListOutboxMessagesOptions().queryKey,
			});
			return result;
		},
		[
			createMutation.mutateAsync,
			updateMutation.mutateAsync,
			contentOf,
			queryClient,
		],
	);

	// One entry takes one write at a time. Overlapping writes settle in whatever
	// order the network gives them, so an older body can land last — and two of
	// them racing while the draft has no id yet each create one.
	const writesRef = useRef<Promise<void>>(Promise.resolve());
	const enqueueSave = useCallback(
		(data: DraftData, acknowledge?: () => void) => {
			const release = registerUpdateBlocker(() => true);
			const written = writtenRef.current;
			const write = writesRef.current
				.then(() => executeSave(data, acknowledge))
				.catch((error: unknown) => {
					if (writtenRef.current === written) writtenRef.current = undefined;
					throw error;
				})
				.finally(release);
			writesRef.current = settled(write);
			return write;
		},
		[executeSave],
	);

	const saveDraft = useCallback(
		(data: DraftData) => {
			const content = contentOf(data);
			if (writtenRef.current === content) return;
			cancelScheduledSave();
			// Sent or discarded: a copy kept in this tab would come back as unsaved.
			if (closedIdsRef.current.has(targetIdRef.current)) return;
			// Said now rather than two seconds from now: the composer is holding
			// text nothing is going to persist, and the moment it starts holding it
			// is the moment the user has to be able to see that.
			if (nothingToCreateYet(targetIdRef.current, data)) {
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
			writtenRef.current = content;
			const acknowledge = stash(data);
			scheduledBlocker.current = registerUpdateBlocker(() => true);
			const write = () => {
				cancelPending.current = undefined;
				const release = scheduledBlocker.current;
				scheduledBlocker.current = undefined;
				if (closedIdsRef.current.has(targetIdRef.current)) {
					release?.();
					return;
				}
				const saving = enqueueSave(data, acknowledge);
				release?.();
				saving.catch((error: unknown) => {
					setSaveError(error);
					setSaveState(SAVE_FAILED);
				});
			};
			const timer = setTimeout(write, 2000);
			cancelPending.current = () => clearTimeout(timer);
		},
		[enqueueSave, cancelScheduledSave, contentOf, stash],
	);

	// Whoever asks for this is acting on the draft right now and owns the
	// outcome, so the failure is returned rather than thrown and `saveError` is
	// left alone — the caller's own message is the accurate one, and setting
	// `saveError` would raise a second "Couldn't save draft" banner beside it.
	const saveImmediately = useCallback(
		(data: DraftData): Promise<ImmediateSave> => {
			cancelScheduledSave();
			writtenRef.current = contentOf(data);
			return enqueueSave(data, stash(data))
				.then(
					(result): ImmediateSave => ({
						outcome: "saved",
						outboxMessageId: result.outboxMessageId,
					}),
				)
				.catch((error: unknown): ImmediateSave => {
					setSaveState(SAVE_FAILED);
					return { outcome: "failed", error };
				});
		},
		[enqueueSave, cancelScheduledSave, contentOf, stash],
	);

	// Called with an id, the entry is closed to autosave for good. Sending and
	// discarding both take the entry out of draft, and the compose effect that
	// schedules autosaves re-runs on every mutation settling — so dropping the
	// pending timer alone leaves the next render free to schedule another write
	// against an entry the server will refuse (#604).
	const stopAutoSave = useCallback(
		(closedOutboxMessageId?: string) => {
			cancelScheduledSave();
			if (closedOutboxMessageId)
				closedIdsRef.current.add(closedOutboxMessageId);
		},
		[cancelScheduledSave],
	);

	return {
		saveState,
		saveError,
		saveDraft,
		saveImmediately,
		stopAutoSave,
		draftIsGone:
			outboxMessageId !== undefined && goneDraftId === outboxMessageId,
		markDraftGone: setGoneDraftId,
		keepEdits: stash,
	};
};
