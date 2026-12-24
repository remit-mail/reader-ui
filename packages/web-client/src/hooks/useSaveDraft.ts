import {
	outboxDetailOperationsGetOutboxMessageOptions,
	outboxDetailOperationsUpdateOutboxMessageMutation,
	outboxOperationsCreateOutboxMessageMutation,
	outboxOperationsListOutboxMessagesOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { outboxDetailOperationsGetOutboxMessage } from "@remit/api-http-client/sdk.gen.ts";
import type { RemitImapOutboxMessageResponse } from "@remit/api-http-client/types.gen.ts";
import type { ComposeSaveState } from "@remit/ui";
import {
	type QueryClient,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import {
	type SetStateAction,
	useCallback,
	useEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import { type OtherText, textIdOf } from "../lib/draft-text";
import { getErrorStatus, isNotFound } from "../lib/error-classifier";
import {
	draftUnderWay,
	isBeingSaved,
	newOpenDraft,
	type OpenDraft,
	settledDraftId,
	updateOpenDraft,
	watchOpenDrafts,
} from "../lib/open-draft";
import { remitHasMail } from "../lib/outbox-status";
import { registerUpdateBlocker } from "../lib/pwa-update";
import { sessionStore } from "../lib/session-storage";
import { dropTakenOut, writeTakenOut } from "../lib/taken-out";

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
	/** The mail this forwards while it is not in the text, and `null` once it is. */
	missingOriginalId?: string | null;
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
	| "missingOriginalId"
>;

const UNSAVED = "remit:unsaved-draft:";

/**
 * What a message is written for while it has no id: `compose`, or the mail it
 * answers and how. The list it was started from doesn't matter, so Compose and
 * Reply find the text again from any of them.
 */
export interface NewMessagePlace {
	name: string;
	/** The text it was opened with, which another message's kept text never replaces. */
	seed?: string;
}

interface Kept {
	/** `null` when nobody could check the session: a sign-out leaves this page. */
	partitionKey: string | null;
	seed?: string;
	/** As the draft has it, so the next save reads the mail first after a reload too. */
	mayBeSent?: boolean;
	/** As the draft has it. A copy from an older app has none. */
	known?: string[];
	/** The files of the original that stay out of a forward without an id. */
	takenOut?: string[];
	edits: UnsavedEdits;
}

const OTHER_TEXTS = "remit:other-draft-texts:";

interface KeptOthers {
	partitionKey: string | null;
	others: readonly OtherText[];
}

/** For a host without a session to check, and for more text than a tab may keep. */
const inThisPage = new Map<string, string>();
/**
 * Whose text it is, for what this page wrote or read under a checked session. The
 * check can fail while remit is away, and this is still the same person: a
 * sign-out leaves the page.
 */
const checkedHere = new Map<string, string>();
const isKnownHere = (key: string): boolean =>
	inThisPage.has(key) || checkedHere.has(key);
const readKept = (key: string): string | undefined =>
	inThisPage.get(key) ?? sessionStore()?.getItem(key) ?? undefined;
const removeKept = (key: string): void => {
	inThisPage.delete(key);
	sessionStore()?.removeItem(key);
};
const writeKept = (key: string, value: string): void => {
	const { partitionKey }: Pick<Kept, "partitionKey"> = JSON.parse(value);
	const store = sessionStore();
	if (partitionKey === null || !store) {
		inThisPage.set(key, value);
		return;
	}
	// An older copy would come back over the draft this one is of.
	removeKept(key);
	checkedHere.set(key, partitionKey);
	try {
		store.setItem(key, value);
	} catch (error) {
		if ((error as Error).name !== "QuotaExceededError") throw error;
		inThisPage.set(key, value);
	}
};

let newMessages = 0;
/** Each new message keeps its own text, so two that were not saved are both there. */
const newMessageKey = (draft: OpenDraft, place: NewMessagePlace): string =>
	draft.keptUnder?.startsWith(`${UNSAVED}${place.name}#`)
		? draft.keptUnder
		: `${UNSAVED}${place.name}#${Date.now()}-${newMessages++}`;

/** The notices on screen about each message, under the key its text is kept by. */
const notices = new Map<string, { save?: string; send?: string }>();
export const noticesAbout = (
	draft: OpenDraft,
): { save?: string; send?: string } => {
	const key = draft.id ? `${UNSAVED}${draft.id}` : (draft.keptUnder ?? "");
	const about = notices.get(key) ?? {};
	notices.set(key, about);
	return about;
};

const moveKept = (draft: OpenDraft, key: string): void => {
	const from = draft.keptUnder;
	draft.keptUnder = key;
	if (!from || from === key) return;
	const about = notices.get(from);
	if (about) notices.set(key, about);
	notices.delete(from);
	const value = readKept(from);
	if (!value) return;
	removeKept(from);
	writeKept(key, value);
};

/**
 * Kept from the moment a save is scheduled until the server acknowledges it. A
 * refused save can renew the session by leaving the document; the renewal returns
 * to this path, and the edits come back only under the same verified partition.
 */
const keepUnsavedEdits = (
	draft: OpenDraft,
	place: NewMessagePlace,
	partitionKey: string | null | undefined,
	edits: UnsavedEdits,
): (() => void) => {
	moveKept(
		draft,
		draft.id ? `${UNSAVED}${draft.id}` : newMessageKey(draft, place),
	);
	const { keptUnder = "" } = draft;
	const value = JSON.stringify({
		partitionKey: partitionKey ?? checkedHere.get(keptUnder) ?? null,
		seed: place.seed,
		mayBeSent: draft.mayBeSent,
		known: draft.known,
		takenOut: [...draft.takenOut],
		edits,
	} satisfies Kept);
	writeKept(keptUnder, value);
	return () => {
		const key = draft.keptUnder ?? "";
		if (inThisPage.get(key) === value) inThisPage.delete(key);
		if (sessionStore()?.getItem(key) === value) sessionStore()?.removeItem(key);
	};
};

/** Where the text for this draft is, or for the next message written here. */
const keptKey = (
	draft: OpenDraft,
	place: NewMessagePlace,
): string | undefined => {
	const key = draft.id ? `${UNSAVED}${draft.id}` : draft.keptUnder;
	if (key && readKept(key)) return key;
	if (draft.id) return undefined;
	return [...inThisPage.keys(), ...Object.keys(sessionStore() ?? {})]
		.filter((key) => {
			if (!key.startsWith(`${UNSAVED}${place.name}#`)) return false;
			// One that is being saved goes to Drafts, or comes back when that fails.
			if (draftUnderWay((other) => other !== draft && other.keptUnder === key))
				return false;
			const { seed }: Kept = JSON.parse(readKept(key) ?? "{}");
			return place.seed === undefined || place.seed === seed;
		})
		.sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
		.at(-1);
};

export const hasUnsavedEdits = (
	draft: OpenDraft,
	place: NewMessagePlace,
): boolean => keptKey(draft, place) !== undefined;

/** Text from before a reload fills the fields only once the session is checked. */
export const waitsForSession = (
	partitionKey: string | null | undefined,
	draft: OpenDraft,
	place: NewMessagePlace,
): boolean => {
	if (partitionKey !== undefined) return false;
	const others = `${OTHER_TEXTS}${draft.id}`;
	return [keptKey(draft, place), readKept(others) && others].some(
		(key) => !!key && !isKnownHere(key),
	);
};

/** What is kept there under the verified partition; another identity's is discarded. */
const readChecked = <T extends Pick<Kept, "partitionKey">>(
	partitionKey: string | null | undefined,
	key: string,
): T | undefined => {
	const raw = readKept(key);
	if (!raw || (!partitionKey && !isKnownHere(key))) return undefined;
	const kept: T = JSON.parse(raw);
	if (
		partitionKey &&
		kept.partitionKey !== null &&
		kept.partitionKey !== partitionKey
	) {
		removeKept(key);
		return undefined;
	}
	if (kept.partitionKey) checkedHere.set(key, kept.partitionKey);
	return kept;
};

/** This draft's kept edits, which also say what remit can have of this tab. */
export const takeUnsavedEdits = (
	partitionKey: string | null | undefined,
	draft: OpenDraft,
	place: NewMessagePlace,
): UnsavedEdits | undefined => {
	const key = keptKey(draft, place);
	const kept = key && readChecked<Kept>(partitionKey, key);
	if (!kept) return undefined;
	if (kept.mayBeSent) draft.mayBeSent = true;
	for (const partPath of kept.takenOut ?? []) draft.takenOut.add(partPath);
	draft.keptUnder = key;
	draft.known = [...(kept.known ?? []), ...draft.known, textIdOf(kept.edits)];
	return kept.edits;
};

/** The texts that were kept apart from this draft. */
export const takeOtherTexts = (
	partitionKey: string | null | undefined,
	draft: OpenDraft,
): void => {
	if (!draft.id) return;
	const kept = readChecked<KeptOthers>(
		partitionKey,
		`${OTHER_TEXTS}${draft.id}`,
	);
	updateOpenDraft(draft, { others: kept?.others ?? [] });
};

const keepOtherTexts = (
	draft: OpenDraft,
	partitionKey: string | null | undefined,
	others: readonly OtherText[],
): void => {
	const key = `${OTHER_TEXTS}${draft.id}`;
	if (others.length === 0) removeKept(key);
	else
		writeKept(
			key,
			JSON.stringify({
				partitionKey: partitionKey ?? checkedHere.get(key) ?? null,
				others,
			} satisfies KeptOthers),
		);
	updateOpenDraft(draft, { others });
};

/** What remit has takes the place of the text here, which is kept apart by then. */
export const takeRemitText = (
	draft: OpenDraft,
	mail: RemitImapOutboxMessageResponse,
): void => {
	draft.known = [textIdOf(mail)];
	draft.turn += 1;
	draft.typedSince = undefined;
	draft.typedWhole = undefined;
	updateOpenDraft(draft, { newer: undefined });
};

/** From the moment a Send goes out, until remit says that it didn't send the mail. */
export const markMayBeSent = (draft: OpenDraft, mayBeSent: boolean): void => {
	draft.mayBeSent = mayBeSent;
	const key = draft.keptUnder;
	const raw = key && readKept(key);
	if (!key || !raw) return;
	const kept: Kept = JSON.parse(raw);
	const isKnown = isKnownHere(key);
	writeKept(key, JSON.stringify({ ...kept, mayBeSent } satisfies Kept));
	// Older text that nobody could check yet stays off the screen.
	if (!isKnown) checkedHere.delete(key);
};

/** The reader threw this draft away, so its kept edits must not come back. */
export const dropUnsavedEdits = (draft: OpenDraft): void => {
	if (draft.keptUnder) removeKept(draft.keptUnder);
	if (draft.id) removeKept(`${UNSAVED}${draft.id}`);
};

/** Remit has the mail already, so nothing is written to it. */
class AlreadySentError extends Error {}

/** Remit has a text that was typed somewhere else, and nothing was saved over it. */
export class ChangedElsewhereError extends Error {}

export const isChangedElsewhere = (error: unknown): boolean =>
	error instanceof ChangedElsewhereError;

/** Whether this is what the last Send carries. */
export const isWhatWasSent = (draft: OpenDraft, data: DraftData): boolean =>
	draft.sent === JSON.stringify(data);

/** The draft is not there to write to any more. */
export const isDraftGone = (error: unknown): boolean =>
	isNotFound(error) || error instanceof AlreadySentError;

interface UseSaveDraftOptions {
	partitionKey?: string | null;
	outboxMessageId?: string;
	place: NewMessagePlace;
	/** The draft has an id, and the text on screen is what was saved under it. */
	onDraftCreated: (id: string) => void;
	/** Another composer's save gave the draft on screen its id. */
	onIdFound: (id: string) => void;
	/**
	 * Runs before the next write starts, so that write goes to the right draft. The
	 * composer can be closed by then, or on another draft.
	 */
	onDraftSaved: (saved: SavedDraft, draft: OpenDraft) => void;
	/** An autosave failed. The composer can be closed by then, or on another draft. */
	onSaveFailed: (error: unknown, draft: OpenDraft, data: DraftData) => void;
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
	// A composer can have the answer and not have filled its fields from it yet.
	const isWaitedFor = copy.state.fetchStatus !== "idle" || copy.isActive();
	copy.reset();
	// Whoever waits for the read gets its failure from the copy.
	if (isWaitedFor) copy.fetch().catch(() => undefined);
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
/** Newer text has its own alert, which says that this one isn't saved. */
const stateAfter = (error: unknown): ComposeSaveState =>
	isChangedElsewhere(error) ? IDLE : SAVE_FAILED;

/** The draft to go on with: one that is still under way here, or a new object for it. */
const openDraftFor = (
	outboxMessageId: string | undefined,
	place: NewMessagePlace,
): OpenDraft => {
	const known = draftUnderWay((draft) =>
		outboxMessageId === undefined
			? !draft.isLeft &&
				draft.id === undefined &&
				!!draft.keptUnder?.startsWith(`${UNSAVED}${place.name}#`)
			: draft.id === outboxMessageId,
	);
	if (!known) return newOpenDraft(outboxMessageId);
	// What is read from the server now can differ from what was written here.
	known.written = undefined;
	known.isLeft = false;
	known.isGone = false;
	known.newer = undefined;
	return known;
};

const settled = (promise: Promise<unknown>): Promise<void> =>
	promise.then(
		() => undefined,
		() => undefined,
	);

/** Past the copy in the browser, which the composer shows. */
const readMail = (
	outboxMessageId: string,
): Promise<RemitImapOutboxMessageResponse> =>
	outboxDetailOperationsGetOutboxMessage({
		path: { outboxMessageId },
		throwOnError: true,
	}).then(({ data }) => data);

export const useSaveDraft = ({
	partitionKey,
	outboxMessageId,
	place,
	onDraftCreated,
	onIdFound,
	onDraftSaved,
	onSaveFailed,
}: UseSaveDraftOptions) => {
	const [saveState, setSaveState] = useState<ComposeSaveState>(IDLE);
	const mounted = useRef(true);
	useEffect(() => {
		mounted.current = true;
		return () => {
			mounted.current = false;
		};
	}, []);
	const onDraftCreatedRef = useRef(onDraftCreated);
	onDraftCreatedRef.current = onDraftCreated;
	const onIdFoundRef = useRef(onIdFound);
	onIdFoundRef.current = onIdFound;
	const onDraftSavedRef = useRef(onDraftSaved);
	onDraftSavedRef.current = onDraftSaved;
	const onSaveFailedRef = useRef(onSaveFailed);
	onSaveFailedRef.current = onSaveFailed;
	const cancelScheduledSave = useCallback((draft: OpenDraft) => {
		draft.scheduled?.cancel();
		draft.scheduled = undefined;
		draft.written = undefined;
	}, []);
	const queryClient = useQueryClient();

	// The prop is another draft than the open one, except when it is the id that
	// a save just gave this one coming back through the address.
	const propIdRef = useRef(outboxMessageId);
	const [firstDraft] = useState(() => openDraftFor(outboxMessageId, place));
	const openDraftRef = useRef(firstDraft);
	if (propIdRef.current !== outboxMessageId) {
		propIdRef.current = outboxMessageId;
		if (openDraftRef.current.id !== outboxMessageId) {
			openDraftRef.current.isLeft = true;
			openDraftRef.current = openDraftFor(outboxMessageId, place);
			setSaveState(IDLE);
		}
	}
	const openDraft = openDraftRef.current;
	const isOpen = useCallback(
		(draft: OpenDraft) => mounted.current && openDraftRef.current === draft,
		[],
	);
	// Another composer can be getting this draft its id, or a new one.
	useEffect(() => {
		if (openDraft.unanswered === 0) return;
		const before = openDraft.id;
		void settledDraftId(openDraft).then((id) => {
			if (id && id !== before && isOpen(openDraft) && !openDraft.isClosed)
				onIdFoundRef.current(id);
		});
	}, [openDraft, isOpen]);
	useEffect(() => {
		openDraft.shownIn += 1;
		return () => {
			openDraft.shownIn -= 1;
		};
	}, [openDraft]);
	const isSending = useSyncExternalStore(
		watchOpenDrafts,
		() => openDraft.isBeingSent,
	);
	const isClosed = useSyncExternalStore(
		watchOpenDrafts,
		() => openDraft.isClosed,
	);
	const draftIsGone = useSyncExternalStore(
		watchOpenDrafts,
		() => openDraft.isGone,
	);
	const markDraftGone = useCallback(
		(draft: OpenDraft) =>
			updateOpenDraft(draft, { isGone: true, newer: undefined }),
		[],
	);
	const newer = useSyncExternalStore(watchOpenDrafts, () => openDraft.newer);
	const others = useSyncExternalStore(watchOpenDrafts, () => openDraft.others);
	const closedHereRef = useRef(new WeakSet<OpenDraft>());
	/** The state beside Send is about the draft on screen. */
	const showSaveState = useCallback(
		(draft: OpenDraft, state: SetStateAction<ComposeSaveState>) => {
			if (openDraftRef.current === draft) setSaveState(state);
		},
		[],
	);

	const createMutation = useMutation({
		...outboxOperationsCreateOutboxMessageMutation(),
		// Offline it fails at once and says so, where a paused save says nothing.
		networkMode: "always",
	});
	const updateMutation = useMutation({
		...outboxDetailOperationsUpdateOutboxMessageMutation(),
		networkMode: "always",
	});

	const stash = useCallback(
		(draft: OpenDraft, data: UnsavedEdits) => {
			// Sent or discarded, so the text must not come back, except what was
			// typed here while another composer sent it.
			if (draft.isClosed && !draft.isGone) return () => undefined;
			const {
				accountId,
				toAddresses,
				ccAddresses,
				bccAddresses,
				subject,
				textBody,
				htmlBody,
				missingOriginalId,
			} = data;
			return keepUnsavedEdits(draft, place, partitionKey, {
				accountId,
				toAddresses,
				ccAddresses,
				bccAddresses,
				subject,
				textBody,
				htmlBody,
				missingOriginalId,
			});
		},
		[partitionKey, place],
	);

	const setOtherTexts = useCallback(
		(draft: OpenDraft, others: readonly OtherText[]) =>
			keepOtherTexts(draft, partitionKey, others),
		[partitionKey],
	);

	/** Text that is not in the mail that went out is a new message. */
	const keepAsNewMessage = useCallback(
		(from: OpenDraft, data: UnsavedEdits): OpenDraft => {
			const next = newOpenDraft(undefined);
			next.isLeft = true;
			next.takenOut = new Set(from.takenOut);
			stash(next, data);
			return next;
		},
		[stash],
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
			const others = `${OTHER_TEXTS}${draft.id}`;
			dropTakenOut(draft.id);
			draft.id = outboxMessageId;
			if (!draft.isClosed) writeTakenOut(outboxMessageId, draft.takenOut);
			if (draft.others.length > 0) {
				removeKept(others);
				setOtherTexts(draft, draft.others);
			}
			// Another composer can have looked for it under the old id.
			updateOpenDraft(draft, { isGone: false });
			// Text typed since is kept under the id from here on.
			moveKept(draft, `${UNSAVED}${outboxMessageId}`);
			if (isNewest) draft.written = contentOf(draft, data);
			// Persist after close, but do not navigate back into the closed form.
			if (isOpen(draft) && !draft.isClosed)
				onDraftCreatedRef.current(outboxMessageId);
		},
		[contentOf, isOpen, setOtherTexts],
	);

	const readListAgain = useCallback(
		() =>
			queryClient.invalidateQueries({
				queryKey: outboxOperationsListOutboxMessagesOptions().queryKey,
			}),
		[queryClient],
	);

	/**
	 * Remit takes every write, so the mail is read first. An edit makes a draft of
	 * a mail that may have been sent, and it would go out again. And a text from
	 * somewhere else would be gone.
	 */
	const readBeforeWrite = useCallback(
		async (
			draft: OpenDraft,
			outboxMessageId: string,
			turn: number,
		): Promise<void> => {
			const mail = await readMail(outboxMessageId);
			if (draft.turn !== turn) throw new ChangedElsewhereError();
			if (draft.mayBeSent && remitHasMail(mail.status))
				throw new AlreadySentError(mail.status);
			const isOurs = draft.known.includes(textIdOf(mail));
			updateOpenDraft(draft, { newer: isOurs ? undefined : mail });
			if (!isOurs) throw new ChangedElsewhereError();
		},
		[],
	);

	/** The mail as remit has it after a Send without an answer, if it says. */
	const findUnansweredSend = useCallback(
		(
			outboxMessageId: string,
		): Promise<RemitImapOutboxMessageResponse | "gone" | undefined> =>
			readMail(outboxMessageId).catch((error: unknown) =>
				isNotFound(error) ? "gone" : undefined,
			),
		[],
	);

	const executeSave = useCallback(
		async (
			target: OpenDraft,
			data: DraftData,
			turn: number,
			acknowledge: (mail: RemitImapOutboxMessageResponse) => void,
		): Promise<SavedDraft> => {
			showSaveState(target, SAVING);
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
							missingOriginalId: data.missingOriginalId,
						},
					});
				// A refused From refuses the whole save, and what was typed is worth
				// keeping under the account the draft has.
				let refusal: unknown;
				const changesFrom = data.accountId !== target.accountId;
				const draft = await readBeforeWrite(target, targetId, turn)
					.then(() => update(changesFrom ? data.accountId : undefined))
					.catch(async (error: unknown) => {
						// That Send can arrive between the read and the write.
						if (getErrorStatus(error) === 409)
							await readBeforeWrite(target, targetId, turn);
						throw error;
					})
					.catch(async (error: unknown) => {
						if (!changesFrom || !mayRefuseAccount(error)) throw error;
						refusal = error;
						await readBeforeWrite(target, targetId, turn);
						return update();
					});
				forgetDraftCopy(queryClient, targetId);
				acknowledge(draft);
				// That Send can still arrive, and then this is what goes out.
				if (target.mayBeSent) target.sent = JSON.stringify(data);
				showSaveState(target, SAVED);
				// Also when the composer is on another draft by now.
				if (draft.outboxMessageId !== targetId) readListAgain();
				const saved = { draft, chosenAccountId: data.accountId, refusal };
				target.accountId = draft.accountId;
				adoptId(target, draft.outboxMessageId, data);
				onDraftSavedRef.current(saved, target);
				return saved;
			}

			const result = await createMutation.mutateAsync({
				body: {
					...data,
					missingOriginalId: data.missingOriginalId ?? undefined,
					sendImmediately: false,
				},
			});
			acknowledge(result);
			target.accountId = result.accountId;
			adoptId(target, result.outboxMessageId, data);
			readListAgain();
			const saved = { draft: result, chosenAccountId: data.accountId };
			onDraftSavedRef.current(saved, target);
			showSaveState(target, SAVED);
			return saved;
		},
		[
			createMutation.mutateAsync,
			updateMutation.mutateAsync,
			adoptId,
			readListAgain,
			readBeforeWrite,
			showSaveState,
			queryClient,
		],
	);

	const enqueueSave = useCallback(
		(draft: OpenDraft, data: DraftData, acknowledge: () => void) => {
			const release = registerUpdateBlocker(() => true);
			const { written, turn } = draft;
			const text = textIdOf(data);
			draft.known.push(text);
			const answered = (mail: RemitImapOutboxMessageResponse) => {
				acknowledge();
				if (draft.turn !== turn) return;
				draft.known = draft.known.slice(draft.known.lastIndexOf(text));
				// A field that was left out keeps what remit had.
				draft.known.push(textIdOf(mail));
			};
			draft.unanswered += 1;
			const write = draft.writes
				.then(() => executeSave(draft, data, turn, answered))
				.then(async (saved) => {
					if (draft.turn === turn) return saved;
					// It was on its way already, so it can have landed on the newer text.
					const { outboxMessageId } = saved.draft;
					await readBeforeWrite(draft, outboxMessageId, draft.turn);
					throw new ChangedElsewhereError();
				})
				.catch((error: unknown) => {
					// A refused first save can be a 404 too, and that has no draft yet.
					if (draft.id && isDraftGone(error)) markDraftGone(draft);
					if (draft.written === written) draft.written = undefined;
					throw error;
				})
				.finally(() => {
					draft.unanswered -= 1;
					release();
				});
			draft.writes = settled(write);
			return write;
		},
		[executeSave, readBeforeWrite, markDraftGone],
	);

	const saveDraft = useCallback(
		(draft: OpenDraft, data: DraftData) => {
			const content = contentOf(draft, data);
			if (draft.written === content) return;
			cancelScheduledSave(draft);
			// Sent or discarded: a copy kept in this tab would come back as unsaved.
			if (draft.isClosed) return;
			// Said now rather than two seconds from now: the composer is holding
			// text nothing is going to persist, and the moment it starts holding it
			// is the moment the user has to be able to see that.
			if (nothingToCreateYet(draft.id, data)) {
				showSaveState(draft, NOT_SAVED_WITHOUT_A_TO_ADDRESS);
				return;
			}
			// The sentence goes the moment its reason does, rather than standing
			// for the two seconds until the write it is no longer true about
			// lands. Only that sentence is cleared: a "Draft saved" from the
			// previous write is still the truth about this document.
			showSaveState(draft, (current) =>
				current.status === "unsaved" ? IDLE : current,
			);
			draft.written = content;
			const acknowledge = stash(draft, data);
			const release = registerUpdateBlocker(() => true);
			// It can outlive the composer, and the draft being the open one.
			const write = () => {
				clearTimeout(timer);
				draft.scheduled = undefined;
				const saving = enqueueSave(draft, data, acknowledge);
				release();
				saving.catch((error: unknown) => {
					showSaveState(draft, stateAfter(error));
					onSaveFailedRef.current(error, draft, data);
				});
			};
			const timer = setTimeout(write, 2000);
			draft.scheduled = {
				cancel: () => {
					clearTimeout(timer);
					release();
				},
				write,
			};
		},
		[enqueueSave, cancelScheduledSave, contentOf, stash, showSaveState],
	);

	// Whoever asks for this is acting on the draft right now and owns the
	// outcome, so the failure is returned rather than thrown or passed to
	// `onSaveFailed` — the caller's own message is the accurate one, and a second
	// "Couldn't save draft" banner would stand beside it.
	const saveImmediately = useCallback(
		async (
			draft: OpenDraft,
			data: DraftData,
			turn = draft.turn,
		): Promise<ImmediateSave> => {
			if (draft.turn !== turn)
				return { outcome: "failed", error: new ChangedElsewhereError() };
			cancelScheduledSave(draft);
			draft.written = contentOf(draft, data);
			return enqueueSave(draft, data, stash(draft, data))
				.then((saved): ImmediateSave => ({ outcome: "saved", ...saved }))
				.catch((error: unknown): ImmediateSave => {
					showSaveState(draft, stateAfter(error));
					return { outcome: "failed", error };
				});
		},
		[enqueueSave, cancelScheduledSave, contentOf, stash, showSaveState],
	);

	// Sending and discarding both take the entry out of draft, and the compose
	// effect that schedules autosaves re-runs on every mutation settling — so
	// dropping the pending timer alone leaves the next render free to schedule
	// another write against an entry the server will refuse (#604).
	const closeDraft = useCallback(
		(draft: OpenDraft) => {
			cancelScheduledSave(draft);
			closedHereRef.current.add(draft);
			updateOpenDraft(draft, { isClosed: true, isGone: false });
			dropUnsavedEdits(draft);
			if (draft.others.length > 0) setOtherTexts(draft, []);
			dropTakenOut(draft.id);
		},
		[cancelScheduledSave, setOtherTexts],
	);

	const isSaved = useCallback(
		(draft: OpenDraft, data: DraftData) =>
			!isBeingSaved(draft) && draft.written === contentOf(draft, data),
		[contentOf],
	);

	/** Autosaves now instead of in two seconds, and says whether remit has it then. */
	const finishSave = useCallback(
		async (draft: OpenDraft, data: DraftData): Promise<boolean> => {
			saveDraft(draft, data);
			draft.scheduled?.write();
			await draft.writes;
			return isSaved(draft, data);
		},
		[saveDraft, isSaved],
	);

	return {
		saveState,
		saveDraft,
		saveImmediately,
		openDraft,
		isOpen,
		closeDraft,
		isSaved,
		finishSave,
		findUnansweredSend,
		isSending,
		/** Another composer sent it, while it was open here as well. */
		wasSentElsewhere: isClosed && !closedHereRef.current.has(openDraft),
		draftIsGone,
		markDraftGone,
		keepEdits: stash,
		cancelScheduledSave,
		newer,
		others,
		setOtherTexts,
		keepAsNewMessage,
	};
};
