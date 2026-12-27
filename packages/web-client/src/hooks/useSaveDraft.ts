import {
	outboxDetailOperationsGetOutboxMessageOptions,
	outboxDetailOperationsUpdateOutboxMessageMutation,
	outboxOperationsCreateOutboxMessageMutation,
	outboxOperationsListOutboxMessagesOptions,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
	outboxDetailOperationsGetOutboxMessage,
	outboxOperationsListOutboxMessages,
} from "@remit/api-http-client/sdk.gen.ts";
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
import { v4 as uuidv4 } from "uuid";
import { codedApiErrorBody } from "../lib/api";
import { type OtherText, textIdOf } from "../lib/draft-text";
import {
	getErrorStatus,
	isNotFound,
	mayHaveHappened,
	plainReason,
} from "../lib/error-classifier";
import {
	draftUnderWay,
	isBeingSaved,
	newOpenDraft,
	type OpenDraft,
	openedDrafts,
	settledDraftId,
	tellWatchers,
	updateOpenDraft,
	watchOpenDrafts,
} from "../lib/open-draft";
import { remitHasMail } from "../lib/outbox-status";
import { registerUpdateBlocker } from "../lib/pwa-update";
import { sessionStore } from "../lib/session-storage";
import { dropTakenOut, readTakenOut, writeTakenOut } from "../lib/taken-out";
import { dropDraftFromOutboxList, putInOutboxList } from "./useOutboxList";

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

export interface SaveFailure {
	reason: string;
	/** The same text gets the same answer, so only a person tries it again. */
	isRefused: boolean;
	tries: number;
	at: number;
}

/** Whether the address is this place, or this draft there. A slash can follow it. */
export const isAddressAt = (
	{ name }: NewMessagePlace,
	outboxMessageId?: string,
): boolean =>
	location.pathname
		.replace(/\/+$/, "")
		.endsWith(`/${name}${outboxMessageId ? `/${outboxMessageId}` : ""}`);

interface Kept {
	/** `null` when nobody could check the session: a sign-out leaves this page. */
	partitionKey: string | null;
	seed?: string;
	/**
	 * As the draft has it, so the next save reads the mail first after a reload too.
	 * Without a draft it is the text that a Send without an answer carried.
	 */
	mayBeSent?: boolean;
	/** As the draft has it, like `known`. A copy from an older app has neither. */
	draftKey?: string;
	known?: string[];
	madeAt?: number;
	/** The files of the original that stay out of a forward without an id. */
	takenOut?: string[];
	/** Why these edits are not a draft yet. */
	failure?: SaveFailure;
	edits: DraftData;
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
	if (readKept(key) === undefined) return;
	inThisPage.delete(key);
	sessionStore()?.removeItem(key);
	tellWatchers();
};
const writeKept = (key: string, value: string): void => {
	const { partitionKey }: Pick<Kept, "partitionKey"> = JSON.parse(value);
	const store = sessionStore();
	if (partitionKey === null || !store) {
		inThisPage.set(key, value);
		tellWatchers();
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
	tellWatchers();
};

/** A new message that answers nothing. */
export const NEW_MESSAGE: NewMessagePlace = { name: "compose" };

let newMessages = 0;
/** Each new message keeps its own text, so two that were not saved are both there. */
const nextKey = ({ name }: NewMessagePlace): string =>
	`${UNSAVED}${name}#${Date.now()}-${newMessages++}`;
const newMessageKey = (draft: OpenDraft, place: NewMessagePlace): string =>
	draft.keptUnder?.startsWith(`${UNSAVED}${place.name}#`)
		? draft.keptUnder
		: nextKey(place);

/** The notices on screen about each message, under the key its text is kept by. */
const notices = new Map<string, { save?: string; send?: string }>();
export const noticesAbout = (
	draft: Pick<OpenDraft, "id" | "keptUnder">,
): { save?: string; send?: string } => {
	const key = draft.id ? `${UNSAVED}${draft.id}` : (draft.keptUnder ?? "");
	const about = notices.get(key) ?? {};
	notices.set(key, about);
	return about;
};

const moveKept = (draft: Pick<OpenDraft, "keptUnder">, key: string): void => {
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
	edits: DraftData,
): (() => void) => {
	moveKept(
		draft,
		draft.id ? `${UNSAVED}${draft.id}` : newMessageKey(draft, place),
	);
	const { keptUnder = "" } = draft;
	const before: Kept | null = JSON.parse(readKept(keptUnder) ?? "null");
	const isSame = JSON.stringify(before?.edits) === JSON.stringify(edits);
	const value = JSON.stringify({
		partitionKey: partitionKey ?? checkedHere.get(keptUnder) ?? null,
		seed: place.seed,
		mayBeSent: draft.mayBeSent,
		draftKey: draft.draftKey,
		known: draft.known,
		madeAt: draft.madeAt,
		takenOut: [...draft.takenOut],
		failure: isSame ? before?.failure : undefined,
		edits,
	} satisfies Kept);
	writeKept(keptUnder, value);
	return () => {
		// Another save is still to come, which can put another text over this one.
		if (draft.unanswered > 1 || draft.cancelScheduled) return;
		const key = draft.keptUnder ?? "";
		const kept: Kept | null = JSON.parse(readKept(key) ?? "null");
		if (JSON.stringify(kept?.edits) === JSON.stringify(edits)) removeKept(key);
	};
};

/** These are about the moment or the session, and not about the text. */
const MAY_PASS = [401, 408, 429];

const keepFailure = (
	draft: OpenDraft,
	edits: DraftData,
	error: unknown,
): void => {
	const key = draft.keptUnder;
	const raw = key && readKept(key);
	if (!raw) return;
	const kept: Kept = JSON.parse(raw);
	// Typed since, so this answer isn't about it.
	if (JSON.stringify(kept.edits) !== JSON.stringify(edits)) return;
	const failure = {
		reason: plainReason(error),
		isRefused:
			!mayHaveHappened(error) && !MAY_PASS.includes(getErrorStatus(error) ?? 0),
		tries: (kept.failure?.tries ?? 0) + 1,
		at: Date.now(),
	};
	writeKept(key, JSON.stringify({ ...kept, failure } satisfies Kept));
};

const MAX_TRIES = 10;

/** When a text that couldn't be saved is saved again by itself, if ever. */
export const nextTryAt = (failure: SaveFailure | undefined): number => {
	if (!failure) return 0;
	const { isRefused, tries, at } = failure;
	if (isRefused || tries >= MAX_TRIES) return Number.POSITIVE_INFINITY;
	return at + 1000 * 2 ** tries;
};

const keptKeys = (start: string): string[] =>
	[...inThisPage.keys(), ...Object.keys(sessionStore() ?? {})].filter((key) =>
		key.startsWith(start),
	);

/** Where the text for this draft is, or for the next message written here. */
const keptKey = (
	draft: OpenDraft,
	place: NewMessagePlace,
): string | undefined => {
	const key = draft.id ? `${UNSAVED}${draft.id}` : draft.keptUnder;
	if (key && readKept(key)) return key;
	if (draft.id || draft.hasLookedForText) return undefined;
	return keptKeys(`${UNSAVED}${place.name}#`)
		.filter((key) => {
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
): DraftData | undefined => {
	const key = keptKey(draft, place);
	draft.hasLookedForText = true;
	const kept = key && readChecked<Kept>(partitionKey, key);
	if (!kept) return undefined;
	if (kept.mayBeSent && draft.id) draft.mayBeSent = true;
	for (const partPath of kept.takenOut ?? []) draft.takenOut.add(partPath);
	draft.keptUnder = key;
	draft.draftKey = kept.draftKey ?? draft.draftKey;
	draft.madeAt ??= kept.madeAt;
	draft.known = [...(kept.known ?? []), ...draft.known, textIdOf(kept.edits)];
	tellWatchers();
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

/** What was put aside before the session check answered is only in this page. */
export const keepOtherTextsFor = (partitionKey: string): void => {
	for (const key of keptKeys(OTHER_TEXTS)) {
		const kept: KeptOthers = JSON.parse(readKept(key) ?? "");
		if (kept.partitionKey === null)
			writeKept(
				key,
				JSON.stringify({ ...kept, partitionKey } satisfies KeptOthers),
			);
	}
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

/** Goes along with the text that is kept of it. */
const mark = (
	draft: OpenDraft,
	marks: Partial<Pick<OpenDraft, "mayBeSent" | "madeAt">>,
): void => {
	Object.assign(draft, marks);
	const key = draft.keptUnder;
	const raw = key && readKept(key);
	if (!key || !raw) return;
	const kept: Kept = JSON.parse(raw);
	const isKnown = isKnownHere(key);
	writeKept(key, JSON.stringify({ ...kept, ...marks } satisfies Kept));
	// Older text that nobody could check yet stays off the screen.
	if (!isKnown) checkedHere.delete(key);
};

/** From the moment a Send goes out, until remit says that it didn't send the mail. */
export const markMayBeSent = (draft: OpenDraft, mayBeSent: boolean): void =>
	mark(draft, { mayBeSent });

/** The reader threw this draft away, so its kept edits must not come back. */
export const dropUnsavedEdits = (draft: OpenDraft): void => {
	if (draft.keptUnder) removeKept(draft.keptUnder);
	if (draft.id) removeKept(`${UNSAVED}${draft.id}`);
};

/** A text that only this tab has, and that belongs to no draft. */
export interface WaitingText {
	key: string;
	/** What it is written for, as `NewMessagePlace` has it. */
	place: string;
	keptAt: number;
	accountId: string;
	toAddresses: string[];
	ccAddresses: string[];
	bccAddresses: string[];
	subject: string;
	textBody?: string;
	mayBeSent: boolean;
	failure?: SaveFailure;
	/** A composer shows it. */
	isOpen: boolean;
	/** It is on its way to Drafts, and nobody can change it until there is an answer. */
	isSaving: boolean;
}

const isBusy = (draft: OpenDraft): boolean =>
	isBeingSaved(draft) || draft.isBeingSent;

/** The newest first. */
export const waitingTexts = (): WaitingText[] =>
	keptKeys(UNSAVED)
		.filter((key) => key.includes("#") && isKnownHere(key))
		.flatMap((key): WaitingText[] => {
			const holders = openedDrafts(({ keptUnder }) => keptUnder === key);
			const {
				edits,
				mayBeSent = false,
				failure,
			}: Kept = JSON.parse(readKept(key) ?? "");
			return [
				{
					key,
					place: key.slice(UNSAVED.length, key.lastIndexOf("#")),
					keptAt: Number.parseInt(key.slice(key.lastIndexOf("#") + 1), 10),
					accountId: edits.accountId,
					toAddresses: edits.toAddresses,
					ccAddresses: edits.ccAddresses,
					bccAddresses: edits.bccAddresses,
					subject: edits.subject,
					textBody: edits.textBody,
					mayBeSent,
					failure,
					isOpen: holders.some(({ shownIn }) => shownIn > 0),
					isSaving: holders.some(isBusy),
				},
			];
		})
		.sort((a, b) => b.keptAt - a.keptAt);

/** The next new message opens with this text. */
export const openWaitingTextNext = (key: string): void =>
	moveKept({ keptUnder: key }, nextKey(NEW_MESSAGE));

export const dropWaitingText = (key: string): void => removeKept(key);

export const hasTextOf = (outboxMessageId: string): boolean =>
	[UNSAVED, OTHER_TEXTS].some(
		(start) => readKept(`${start}${outboxMessageId}`) !== undefined,
	);

export const hasKeptTexts = (): boolean =>
	keptKeys(UNSAVED).length + keptKeys(OTHER_TEXTS).length > 0;

/** Every text kept here, once the session says whose it is. */
export const checkKeptTexts = (
	partitionKey: string | null | undefined,
): void => {
	for (const start of [UNSAVED, OTHER_TEXTS])
		for (const key of keptKeys(start)) readChecked(partitionKey, key);
	tellWatchers();
};

const ofDraft = (key: string): string | undefined =>
	key.includes("#")
		? undefined
		: key.slice(key.startsWith(UNSAVED) ? UNSAVED.length : OTHER_TEXTS.length);

/** Whether a Send from here may have taken this draft's text, if it is kept. */
export const keptMayBeSent = (outboxMessageId: string): boolean =>
	JSON.parse(readKept(`${UNSAVED}${outboxMessageId}`) ?? "{}").mayBeSent ===
	true;

const isInUse = (outboxMessageId: string): boolean =>
	openedDrafts(({ id }) => id === outboxMessageId).some(
		(draft) => draft.shownIn > 0 || isBusy(draft),
	);

/** The drafts that this tab has text of, and that nobody has open here. */
export const draftsWithKeptText = (): string[] => [
	...new Set(
		[...keptKeys(UNSAVED), ...keptKeys(OTHER_TEXTS)].flatMap((key) => {
			const id = ofDraft(key);
			return id && !isInUse(id) ? [id] : [];
		}),
	),
];

/**
 * Nothing leads to a draft that is gone, so what this tab has of it is a new
 * message from here on. When somebody deleted it here, `deleted` is what it held,
 * without a mail if there was nothing to compare it with: the text that opening it would have shown
 * goes with it. When it was sent somewhere else, `sent` is that mail, and the text
 * that is in it needs no draft.
 */
export const freeKeptTexts = (
	outboxMessageId: string,
	{
		deleted,
		sent,
	}: {
		deleted?: { mail: RemitImapOutboxMessageResponse | undefined };
		sent?: RemitImapOutboxMessageResponse;
	} = {},
): void => {
	const own = `${UNSAVED}${outboxMessageId}`;
	const apart = `${OTHER_TEXTS}${outboxMessageId}`;
	const typed: Kept | undefined =
		JSON.parse(readKept(own) ?? "null") ?? undefined;
	const { others = [], partitionKey = null }: Partial<KeptOthers> = JSON.parse(
		readKept(apart) ?? "{}",
	);
	const goesWithIt =
		deleted &&
		(!deleted.mail ||
			!typed?.known ||
			typed.known.includes(textIdOf(deleted.mail)));
	const takenOut = readTakenOut(outboxMessageId);
	const free = (
		from: string,
		{
			partitionKey,
			mayBeSent,
			madeAt,
			known,
		}: Pick<Kept, "partitionKey" | "mayBeSent" | "madeAt" | "known">,
		edits: DraftData,
	) => {
		if (sent && textIdOf(sent) === textIdOf(edits)) return;
		const key = nextKey(NEW_MESSAGE);
		const isKnown = isKnownHere(from);
		writeKept(
			key,
			JSON.stringify({
				partitionKey,
				mayBeSent,
				madeAt,
				known: madeAt === undefined ? undefined : known,
				takenOut,
				edits,
			} satisfies Kept),
		);
		if (!isKnown) checkedHere.delete(key);
	};
	for (const { edits } of others) free(apart, { partitionKey }, edits);
	if (typed && !goesWithIt) free(own, typed, typed.edits);
	removeKept(own);
	removeKept(apart);
	dropTakenOut(outboxMessageId);
};

/** Remit has the mail already, so nothing is written to it. */
class AlreadySentError extends Error {}

/** The same, and that mail has the whole text, so nothing is left to keep. */
class IsThatMailError extends AlreadySentError {}

export const isThatMail = (error: unknown): boolean =>
	error instanceof IsThatMailError;

/** Remit has a text that was typed somewhere else, and nothing was saved over it. */
export class ChangedElsewhereError extends Error {}

export const isChangedElsewhere = (error: unknown): boolean =>
	error instanceof ChangedElsewhereError;

/** Whether this is what the last Send carries. */
export const isWhatWasSent = (draft: OpenDraft, data: DraftData): boolean =>
	draft.sent === JSON.stringify(data);

/** An earlier try of this first save made a draft, and that one is gone. */
const isFirstSaveGone = (error: unknown): boolean =>
	codedApiErrorBody(error)?.code === "draft_gone";

/** The draft is not there to write to any more. */
export const isDraftGone = (error: unknown): boolean =>
	isNotFound(error) ||
	error instanceof AlreadySentError ||
	isFirstSaveGone(error);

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
	const [openHere] = openedDrafts(
		(draft) =>
			!draft.isLeft &&
			!draft.isClosed &&
			draft.id === outboxMessageId &&
			draft.openAt?.place === place.name,
	);
	const known =
		openHere ??
		(outboxMessageId === undefined
			? undefined
			: draftUnderWay((draft) => draft.id === outboxMessageId));
	if (!known) return newOpenDraft(outboxMessageId);
	// Whoever opens it again after it was left reads its files from the server.
	if (known.isLeft) known.openAt = undefined;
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
export const readMail = (
	outboxMessageId: string,
	signal?: AbortSignal,
): Promise<RemitImapOutboxMessageResponse> =>
	outboxDetailOperationsGetOutboxMessage({
		path: { outboxMessageId },
		signal,
		throwOnError: true,
	}).then(({ data }) => data);

/** The mail as remit has it, if it says. */
export const findMail = (
	outboxMessageId: string,
): Promise<RemitImapOutboxMessageResponse | "gone" | undefined> =>
	readMail(outboxMessageId).catch((error: unknown) =>
		isNotFound(error) ? "gone" : undefined,
	);

/** The newest ones, which is every draft of nearly everybody. */
const readDrafts = async (): Promise<RemitImapOutboxMessageResponse[]> => {
	const { data } = await outboxOperationsListOutboxMessages({
		query: { status: ["draft"] },
		throwOnError: true,
	});
	return data.items;
};

/**
 * This draft under the id that a From change without an answer gave it. Not when
 * somebody else changed it since, or when this tab has another text of it.
 */
const findMoved = async ({
	id,
	madeAt,
	known,
}: OpenDraft): Promise<RemitImapOutboxMessageResponse | undefined> => {
	if (madeAt === undefined) return undefined;
	return (await readDrafts()).find(
		(mail) =>
			mail.createdAt === madeAt &&
			mail.outboxMessageId !== id &&
			known.includes(textIdOf(mail)) &&
			!isInUse(mail.outboxMessageId) &&
			!hasTextOf(mail.outboxMessageId),
	);
};

/**
 * The same draft without this key: a From change gave it another id, or the text was
 * kept before drafts had a key. It can be another draft with the same words, so only
 * for a text that nobody has open: typing on would write over that draft, a Send would
 * send it, and Discard would delete it.
 */
const findSameDraft = async (
	data: DraftData,
): Promise<RemitImapOutboxMessageResponse | undefined> =>
	(await readDrafts()).find(
		(mail) =>
			mail.accountId === data.accountId &&
			(mail.missingOriginalId ?? null) === (data.missingOriginalId ?? null) &&
			textIdOf(mail) === textIdOf(data),
	);

/** One at a time, so that a text which is there twice finds the first one. */
let lastRescue: Promise<void> = Promise.resolve();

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
		draft.cancelScheduled?.();
		draft.cancelScheduled = undefined;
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
		tellWatchers();
		return () => {
			openDraft.shownIn -= 1;
			tellWatchers();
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
	const readListAgain = useCallback(
		() =>
			queryClient.invalidateQueries({
				queryKey: outboxOperationsListOutboxMessagesOptions().queryKey,
			}),
		[queryClient],
	);
	/** From here on the server's draft has the row, and not the text kept here. */
	const showInList = useCallback(
		(
			draft: OpenDraft,
			mail: RemitImapOutboxMessageResponse,
			idBefore?: string,
		) => {
			// Sent or discarded during the save, so its row doesn't come back.
			if (draft.isClosed) readListAgain();
			else putInOutboxList(queryClient, mail, idBefore);
		},
		[queryClient, readListAgain],
	);

	const markDraftGone = useCallback(
		(draft: OpenDraft) => {
			updateOpenDraft(draft, { isGone: true, newer: undefined });
			// Its row leads nowhere now.
			if (draft.id) dropDraftFromOutboxList(queryClient, draft.id);
			else readListAgain();
		},
		[queryClient, readListAgain],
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
		(draft: OpenDraft, data: DraftData) => {
			// Sent or discarded, so the text must not come back, except what was
			// typed here while another composer sent it.
			if (draft.isClosed && !draft.isGone) return () => undefined;
			return keepUnsavedEdits(draft, place, partitionKey, data);
		},
		[partitionKey, place],
	);

	const setOtherTexts = useCallback(
		(draft: OpenDraft, others: readonly OtherText[]) =>
			keepOtherTexts(draft, partitionKey, others),
		[partitionKey],
	);

	/** Text that its draft can't hold is a new message. */
	const keepAsNewMessage = useCallback(
		(from: OpenDraft, data: DraftData, mayBeSent = false): OpenDraft => {
			const next = newOpenDraft(undefined);
			next.isLeft = true;
			next.takenOut = new Set(from.takenOut);
			next.mayBeSent = mayBeSent;
			stash(next, data);
			// Only the kept text says so: this message itself was never sent.
			next.mayBeSent = false;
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
				// The save can be from before the session check answered.
				keepOtherTexts(
					draft,
					partitionKey ?? checkedHere.get(others),
					draft.others,
				);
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
		[contentOf, isOpen, partitionKey],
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
		): Promise<RemitImapOutboxMessageResponse> => {
			const mail = await readMail(outboxMessageId);
			if (draft.turn !== turn) throw new ChangedElsewhereError();
			// One that was unfiled when it was opened can be edited on purpose.
			const isOpenedUnfiled =
				mail.status === "unfiled" &&
				draft.status === "unfiled" &&
				!draft.mayBeSent;
			if (remitHasMail(mail.status) && !isOpenedUnfiled)
				throw new AlreadySentError(mail.status);
			const isOurs = draft.known.includes(textIdOf(mail));
			updateOpenDraft(draft, { newer: isOurs ? undefined : mail });
			if (!isOurs) throw new ChangedElsewhereError();
			return mail;
		},
		[],
	);

	/** An earlier try of the first save made a draft, and that is a mail by now. */
	const showAsThatMail = useCallback(
		(
			draft: OpenDraft,
			data: DraftData,
			mail: RemitImapOutboxMessageResponse,
		): never => {
			const isNewest =
				draft.written === undefined || draft.written === contentOf(draft, data);
			// What was typed here becomes a new draft, as for a draft that is gone.
			if (!isNewest || textIdOf(mail) !== textIdOf(data))
				throw new AlreadySentError(mail.status);
			draft.status = mail.status;
			draft.sent = JSON.stringify(data);
			updateOpenDraft(draft, { isClosed: true });
			adoptId(draft, mail.outboxMessageId, data);
			dropUnsavedEdits(draft);
			putInOutboxList(queryClient, mail);
			// It takes away the notice that this text wasn't saved.
			onDraftSavedRef.current(
				{ draft: mail, chosenAccountId: mail.accountId },
				draft,
			);
			throw new IsThatMailError(mail.status);
		},
		[adoptId, contentOf, queryClient],
	);

	const updateDraft = useCallback(
		async (
			target: OpenDraft,
			targetId: string,
			data: DraftData,
			turn: number,
			acknowledge: (mail: RemitImapOutboxMessageResponse) => void,
		): Promise<SavedDraft> => {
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
				.then(({ createdAt }) =>
					update(changesFrom ? data.accountId : undefined).catch(
						(error: unknown) => {
							if (changesFrom && mayHaveHappened(error))
								mark(target, { madeAt: createdAt });
							throw error;
						},
					),
				)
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
			target.madeAt = undefined;
			// That Send can still arrive, and then this is what goes out.
			if (target.mayBeSent) target.sent = JSON.stringify(data);
			showSaveState(target, SAVED);
			// Somebody else's Send took it, and failed.
			const isBack = target.isGone && !target.isClosed;
			if (isBack) updateOpenDraft(target, { isGone: false });
			// Also when the composer is on another draft by now.
			if (draft.outboxMessageId !== targetId || isBack)
				showInList(target, draft, targetId);
			const saved = { draft, chosenAccountId: data.accountId, refusal };
			target.accountId = draft.accountId;
			target.status = draft.status;
			adoptId(target, draft.outboxMessageId, data);
			onDraftSavedRef.current(saved, target);
			return saved;
		},
		[
			updateMutation.mutateAsync,
			adoptId,
			showInList,
			readBeforeWrite,
			showSaveState,
			queryClient,
		],
	);

	const createDraft = useCallback(
		(
			{ draftKey }: OpenDraft,
			data: DraftData,
		): Promise<RemitImapOutboxMessageResponse> =>
			createMutation.mutateAsync({
				body: {
					...data,
					missingOriginalId: data.missingOriginalId ?? undefined,
					draftKey,
					sendImmediately: false,
				},
			}),
		[createMutation.mutateAsync],
	);

	const executeSave = useCallback(
		async (
			target: OpenDraft,
			data: DraftData,
			turn: number,
			acknowledge: (mail: RemitImapOutboxMessageResponse) => void,
			create: typeof createDraft,
		): Promise<SavedDraft> => {
			showSaveState(target, SAVING);
			const moved = await findMoved(target);
			if (moved) {
				const { id } = target;
				target.accountId = moved.accountId;
				target.status = moved.status;
				adoptId(target, moved.outboxMessageId, data);
				showInList(target, moved, id);
			}
			if (target.id)
				return updateDraft(target, target.id, data, turn, acknowledge);
			const isFirstTry = target.known.length < 2;
			const draft = await create(target, data);
			if (draft.status !== "draft") showAsThatMail(target, data, draft);
			// An earlier try can have saved an older text, or on another account.
			const isSaved =
				isFirstTry ||
				(textIdOf(draft) === textIdOf(data) &&
					draft.accountId === data.accountId);
			if (isSaved) acknowledge(draft);
			target.accountId = draft.accountId;
			target.status = draft.status;
			adoptId(target, draft.outboxMessageId, data);
			showInList(target, draft);
			if (isSaved) {
				const saved = { draft, chosenAccountId: data.accountId };
				onDraftSavedRef.current(saved, target);
				showSaveState(target, SAVED);
				return saved;
			}
			return updateDraft(
				target,
				draft.outboxMessageId,
				data,
				turn,
				acknowledge,
			);
		},
		[showAsThatMail, updateDraft, adoptId, showInList, showSaveState],
	);

	const enqueueSave = useCallback(
		(
			draft: OpenDraft,
			data: DraftData,
			acknowledge: () => void,
			create = createDraft,
		) => {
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
				.then(() =>
					data.accountId === draft.accountId ? undefined : draft.files,
				)
				.then(() => executeSave(draft, data, turn, answered, create))
				.then(async (saved) => {
					if (draft.turn === turn) return saved;
					// It was on its way already, so it can have landed on the newer text.
					const { outboxMessageId } = saved.draft;
					await readBeforeWrite(draft, outboxMessageId, draft.turn);
					throw new ChangedElsewhereError();
				})
				.catch((error: unknown) => {
					if (isThatMail(error)) throw error;
					// A refused first save can be a 404 too, and that has no draft yet.
					const isGone =
						isDraftGone(error) && (!!draft.id || !isNotFound(error));
					if (isGone) markDraftGone(draft);
					// Remit refused it, so remit doesn't have this text.
					const last = draft.known.lastIndexOf(text);
					if (!mayHaveHappened(error))
						draft.known = draft.known.filter((_, index) => index !== last);
					// That is not about the text: it can be saved with a new key.
					if (!draft.id && !isGone) keepFailure(draft, data, error);
					if (draft.written === written) draft.written = undefined;
					throw error;
				})
				.finally(() => {
					draft.unanswered -= 1;
					release();
					tellWatchers();
				});
			draft.writes = settled(write);
			return write;
		},
		[createDraft, executeSave, readBeforeWrite, markDraftGone],
	);

	const saveDraft = useCallback(
		(draft: OpenDraft, data: DraftData) => {
			const content = contentOf(draft, data);
			if (draft.written === content) return;
			cancelScheduledSave(draft);
			// Sent or discarded: a copy kept in this tab would come back as unsaved.
			if (draft.isClosed) return;
			draft.written = content;
			const acknowledge = stash(draft, data);
			const release = registerUpdateBlocker(() => true);
			// It can outlive the composer, and the draft being the open one.
			const timer = setTimeout(() => {
				draft.cancelScheduled = undefined;
				const saving = enqueueSave(draft, data, acknowledge);
				release();
				saving.catch((error: unknown) => {
					showSaveState(draft, stateAfter(error));
					onSaveFailedRef.current(error, draft, data);
				});
			}, 2000);
			draft.cancelScheduled = () => {
				clearTimeout(timer);
				release();
			};
			tellWatchers();
		},
		[enqueueSave, cancelScheduledSave, contentOf, stash, showSaveState],
	);

	/** The draft of its first save is gone, so its text goes on as a new one. */
	const startNewDraft = useCallback(
		(draft: OpenDraft) => {
			cancelScheduledSave(draft);
			draft.draftKey = uuidv4();
			updateOpenDraft(draft, { isGone: false });
		},
		[cancelScheduledSave],
	);

	/**
	 * Makes a draft of a text that only this tab has. It says `false` when the text
	 * has to wait here: Drafts shows it, and somebody can go on with it there.
	 */
	const saveAsDraft = useCallback(
		async (draft: OpenDraft, data: DraftData): Promise<boolean> => {
			if (!data.accountId) return false;
			// Remit can have it already, from a save without an answer or another tab.
			draft.known.push(textIdOf(data));
			draft.writes = lastRescue;
			const save = () =>
				enqueueSave(
					draft,
					data,
					stash(draft, data),
					async () =>
						(await findSameDraft(data)) ?? (await createDraft(draft, data)),
				);
			const write = save().catch((error: unknown) => {
				if (isThatMail(error)) return;
				if (draft.id || !draft.isGone) throw error;
				// It can be in Sent, so it is no draft again until somebody asks for that.
				if (isFirstSaveGone(error)) {
					markMayBeSent(draft, true);
					// Only the kept text says so: this message itself was never sent.
					draft.mayBeSent = false;
					throw error;
				}
				startNewDraft(draft);
				return save();
			});
			lastRescue = settled(write);
			return write.then(
				() => true,
				() => false,
			);
		},
		[createDraft, enqueueSave, stash, startNewDraft],
	);

	/** The same for a text that its draft can't hold. */
	const keepAsNewDraft = useCallback(
		(
			from: OpenDraft,
			data: DraftData,
		): { draft: OpenDraft; isSaved: Promise<boolean> } => {
			// It can be in Sent, so it is no draft again until somebody asks for that.
			const mayBeSent =
				from.mayBeSent &&
				from.sent !== undefined &&
				textIdOf(JSON.parse(from.sent)) === textIdOf(data);
			const draft = keepAsNewMessage(from, data, mayBeSent);
			return {
				draft,
				isSaved: mayBeSent ? Promise.resolve(false) : saveAsDraft(draft, data),
			};
		},
		[keepAsNewMessage, saveAsDraft],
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

	return {
		saveState,
		saveDraft,
		saveImmediately,
		openDraft,
		isOpen,
		closeDraft,
		isSaved,
		isSending,
		/** Another composer sent it, while it was open here as well. */
		wasSentElsewhere: isClosed && !closedHereRef.current.has(openDraft),
		draftIsGone,
		markDraftGone,
		startNewDraft,
		keepEdits: stash,
		cancelScheduledSave,
		newer,
		others,
		setOtherTexts,
		keepAsNewMessage,
		keepAsNewDraft,
		saveAsDraft,
	};
};
