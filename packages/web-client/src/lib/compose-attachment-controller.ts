import type {
	RemitImapOutboxAttachmentRejectionReason,
	RemitImapOutboxAttachmentResponse,
	RemitImapOutboxMessageResponse,
} from "@remit/api-http-client/types.gen.ts";
import type { ComposeAttachmentItem, ComposeAttachmentState } from "@remit/ui";
import { formatErrorDetail } from "../components/ui/error-banners";
import { ApiError, codedApiErrorBody } from "./api";
import { copiedAttachmentId } from "./copied-attachment-id";
import { getErrorStatus, isNotFound, plainReason } from "./error-classifier";
import { abortableDelay } from "./mailbox-sync-wait";
import {
	holdWrites,
	type OpenDraft,
	settledDraftId,
	updateOpenDraft,
} from "./open-draft";
import { holdUpdates } from "./pwa-update";
import { writeTakenOut } from "./taken-out";

export type DraftForAttachment =
	| { outcome: "ready"; outboxMessageId: string }
	| { outcome: "refused"; reason: string };

export interface MintedAttachment {
	outboxAttachmentId: string;
	filename: string;
	contentType: string;
	contentId: string;
	uploadUrl: string;
	/** Unix seconds, as returned by the reservation API. */
	uploadExpiresAt: number;
}

export interface CompletedAttachment {
	contentUrl: string;
}

export interface AttachmentPlacement {
	stored: (file: File, contentId: string) => void;
	failed: (file: File) => void;
}

export interface StoredContent {
	filename: string;
	contentType: string;
	contentUrl: string;
}

/** A file of a received mail, before it is on the draft. */
export interface OriginalFile {
	partPath: string;
	filename: string;
	contentType: string;
	sizeBytes: number;
}

/** The requests that place and retain a file on a draft. Each throws on failure. */
export interface AttachmentTransport {
	copy: (
		outboxMessageId: string,
		messageId: string,
		partPath: string,
	) => Promise<RemitImapOutboxAttachmentResponse>;
	mint: (outboxMessageId: string, file: File) => Promise<MintedAttachment>;
	renew: (
		outboxMessageId: string,
		outboxAttachmentId: string,
		signal?: AbortSignal,
	) => Promise<MintedAttachment>;
	put: (uploadUrl: string, file: File, signal: AbortSignal) => Promise<void>;
	complete: (
		outboxMessageId: string,
		outboxAttachmentId: string,
	) => Promise<CompletedAttachment>;
	/** The draft as the server has it now, past the copy in the browser. */
	read: (
		outboxMessageId: string,
		signal: AbortSignal,
	) => Promise<
		Pick<RemitImapOutboxMessageResponse, "attachments" | "updatedAt">
	>;
	/** Refused with a 412 when the draft changed after `updatedAt`. */
	keep: (
		outboxMessageId: string,
		attachmentIds: string[],
		updatedAt: number,
		signal: AbortSignal,
	) => Promise<void>;
}

export interface ComposeAttachmentControllerDeps {
	transport: () => AttachmentTransport;
	ensureDraft: () => Promise<DraftForAttachment>;
	openDraft: () => OpenDraft;
	/** Whether the server no longer has it: moved, sent or deleted somewhere else. */
	isDraftGone: (outboxMessageId: string) => Promise<boolean>;
}

/** Where a file of the mail that is forwarded comes from. */
interface Origin {
	messageId: string;
	partPath: string;
	/** It failed, but not because of the file: Send asks for it again. */
	asksAgain: boolean;
}

interface Entry extends ComposeAttachmentItem {
	origin: Origin | null;
	serverId: string | null;
	file: File | null;
	placement: AttachmentPlacement | null;
	/** The editor it was pasted in closed first, so it stays failed until it is removed. */
	hasLostPlace?: true;
	contentId: string | null;
	contentType: string;
	contentUrl: string | null;
}

/**
 * The files of one draft, as this page has them. A request about them goes to that
 * draft, also once its composer is closed or has another one open. Whoever opens
 * the draft while one is uploaded or removed goes on with them.
 */
interface DraftFiles {
	draft: OpenDraft;
	entries: Entry[];
	/** The composers that show them. */
	shownBy: Set<ComposeAttachmentController>;
	/** What gives up an upload, by the key of its file. */
	inFlight: Map<string, AbortController>;
	reservationsInFlight: Set<Promise<void>>;
	/** Off the screen, and on the draft until the server has dropped them. */
	removing: Map<string, Entry>;
	/** The ids that were taken off here. One that has a row again stays. */
	takenOff: Set<string>;
	/** The mail that is forwarded, once it is known. */
	originalId: string | undefined;
	/** The copy that has no answer yet, and the run it belongs to. */
	copying: { key: string; answered: Promise<void> } | undefined;
	copies: Promise<void> | undefined;
	/** Done once the server has answered to the last removal. */
	dropped: Promise<unknown>;
	/** The keep list that waits for its turn. It isn't made up yet, so it has every removal until then. */
	nextKeep: Promise<unknown> | undefined;
}

/** The waits between the tries of a keep list, while the draft keeps changing. */
const KEEP_WAITS_MS = [250, 500, 1000, 2000];

/**
 * All tries and waits of a keep list together. The row says "Removing…" and the text
 * waits to be saved for that long, also when a request gets no answer.
 */
const KEEP_DEADLINE_MS = 10_000;

const filesOf = new WeakMap<OpenDraft, DraftFiles>();
let nextKey = 0;

/** Per draft, the copies that were asked for, also by a composer that was closed since. */
const copiesAnswered = new Map<string, Promise<unknown>>();

const isTakenOut = ({ draft }: DraftFiles, { origin }: Entry): boolean =>
	origin !== null && draft.takenOut.has(origin.partPath);

interface AttachmentRejection {
	code: "attachment_rejected";
	reason: RemitImapOutboxAttachmentRejectionReason;
	message: string;
}

const isRejection = (error: unknown): error is AttachmentRejection =>
	typeof error === "object" &&
	error !== null &&
	"code" in error &&
	error.code === "attachment_rejected" &&
	"message" in error &&
	typeof error.message === "string";

/**
 * Refusals about the file itself. Pressing again sends the same file and is
 * refused the same way, so the row offers removal and nothing else.
 */
const FINAL_REASONS: ReadonlySet<RemitImapOutboxAttachmentRejectionReason> =
	new Set([
		"EmptyFile",
		"UnusableFilename",
		"FileTooLarge",
		"TooManyAttachments",
	]);

/** The file itself can't be on this draft, and the others still can. */
const CANNOT_COME_ALONG: ReadonlySet<RemitImapOutboxAttachmentRejectionReason> =
	new Set([
		"EmptyFile",
		"FileTooLarge",
		"MessageTooLarge",
		"TooManyAttachments",
	]);

const UPLOADING: ComposeAttachmentState = { status: "uploading" };
const WAITING: ComposeAttachmentState = { status: "waiting" };
const ADDING: ComposeAttachmentState = { status: "adding" };
const ATTACHED: ComposeAttachmentState = { status: "attached" };

const failed = (
	reason: string,
	retryable: boolean,
): ComposeAttachmentState => ({
	status: "failed",
	reason,
	retryable,
});

const unfinished = (filename: string): ComposeAttachmentState =>
	failed(
		`"${filename}" did not finish uploading. Remove it and attach it again.`,
		false,
	);

const refusalOf = (
	filename: string,
	error: unknown,
): ComposeAttachmentState => {
	const rejection = error instanceof ApiError ? error.body : error;
	if (isRejection(rejection)) {
		return failed(rejection.message, !FINAL_REASONS.has(rejection.reason));
	}
	return failed(
		`"${filename}" could not be attached: ${formatErrorDetail(error) ?? "the request failed"}. Try again.`,
		true,
	);
};

/**
 * Why a file of the original isn't on the draft. Unless the file itself is
 * refused, there is nothing wrong with it and it is asked for again.
 */
const copyRefusal = (
	filename: string,
	error: unknown,
): { state: ComposeAttachmentState; asksAgain: boolean } => {
	const refused = (reason: string, retryable = false) => ({
		state: failed(reason, retryable),
		asksAgain: false,
	});
	if (error instanceof ApiError) {
		const { body, status } = error;
		if (isRejection(body) && CANNOT_COME_ALONG.has(body.reason)) {
			// There can be room for it once another file is out.
			const mayFit =
				body.reason === "MessageTooLarge" ||
				body.reason === "TooManyAttachments";
			return refused(body.message, mayFit);
		}
		if (status === 404 || status === 422)
			return refused(`Remit can't read "${filename}" in the original message.`);
	}
	const reason =
		codedApiErrorBody(error)?.code === "message_text_pending"
			? "Remit is still getting the original message."
			: plainReason(error);
	return {
		state: failed(`"${filename}" isn't added yet. ${reason}`, true),
		asksAgain: true,
	};
};

const fromServer = (attachment: RemitImapOutboxAttachmentResponse): Entry => ({
	key: attachment.outboxAttachmentId,
	serverId: attachment.outboxAttachmentId,
	origin: null,
	file: null,
	placement: null,
	contentId: attachment.contentId,
	contentType: attachment.contentType,
	contentUrl: attachment.contentUrl,
	filename: attachment.filename,
	sizeBytes: attachment.sizeBytes,
	state:
		attachment.state === "Stored" ? ATTACHED : unfinished(attachment.filename),
});

/**
 * The files on the draft being written, and the requests that put each one
 * there: reserve room, upload the bytes, confirm them.
 *
 * What the draft keeps is stated to the server as a whole list, and the server
 * drops every file that isn't in it. So the list is what the server has at that
 * moment without what was taken off here, never only what is on the screen:
 * another device can have added a file since. It also waits for every reservation
 * still in flight. A file removed mid-upload is left out once its reservation
 * lands, which is what takes it off the draft — pulling the row alone would leave
 * the upload to finish and the file to go out unseen.
 */
export class ComposeAttachmentController {
	private open: DraftFiles;
	private snapshot: ComposeAttachmentItem[] = [];
	private readonly listeners = new Set<() => void>();
	private readonly removedListeners = new Set<(contentId: string) => void>();
	private loaded = false;

	constructor(public deps: ComposeAttachmentControllerDeps) {
		this.open = this.filesOfOpenDraft();
		this.show();
	}

	private filesOfOpenDraft(): DraftFiles {
		const draft = this.deps.openDraft();
		const files: DraftFiles = filesOf.get(draft) ?? {
			draft,
			entries: [],
			shownBy: new Set(),
			inFlight: new Map(),
			reservationsInFlight: new Set(),
			removing: new Map(),
			takenOff: new Set(),
			originalId: undefined,
			copying: undefined,
			copies: undefined,
			dropped: Promise.resolve(),
			nextKeep: undefined,
		};
		filesOf.set(draft, files);
		files.shownBy.add(this);
		return files;
	}

	private get entries(): Entry[] {
		return this.open.entries;
	}

	subscribe = (listener: () => void): (() => void) => {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	};

	getSnapshot = (): ComposeAttachmentItem[] => this.snapshot;

	owns = (contentId: string): boolean =>
		this.entries.some((entry) => entry.contentId === contentId);

	storedContent = (contentId: string): StoredContent | null => {
		const entry = this.entries.find(
			(candidate) =>
				candidate.contentId === contentId && candidate.contentUrl !== null,
		);
		if (!entry?.contentUrl) return null;
		return {
			filename: entry.filename,
			contentType: entry.contentType,
			contentUrl: entry.contentUrl,
		};
	};

	isLoaded = (): boolean => this.loaded;

	refreshLinks = (
		attachments: readonly RemitImapOutboxAttachmentResponse[],
	): void => {
		const links = new Map(
			attachments.map((attachment) => [
				attachment.outboxAttachmentId,
				attachment.contentUrl,
			]),
		);
		this.set(
			this.open,
			this.entries.map((entry) => {
				const contentUrl =
					entry.serverId === null ? undefined : links.get(entry.serverId);
				return contentUrl === undefined ? entry : { ...entry, contentUrl };
			}),
		);
	};

	onRemoved = (listener: (contentId: string) => void): (() => void) => {
		this.removedListeners.add(listener);
		return () => this.removedListeners.delete(listener);
	};

	/** A request that names the draft by its id is under way or about to start. */
	isBusy = (): boolean =>
		this.open.removing.size > 0 ||
		this.entries.some(
			({ state }) => state.status === "uploading" || state.status === "adding",
		);

	/** What Send can't solve by itself. It waits for the files of the original. */
	blockingReason = (): string | undefined => {
		const removing = [...this.open.removing.values()].find(
			({ origin }) => !origin,
		);
		if (removing) return `Removing "${removing.filename}"…`;
		const uploading = this.entries.find(
			(entry) => entry.state.status === "uploading",
		);
		if (uploading) return `"${uploading.filename}" is still uploading.`;
		const broken = this.entries.find(
			(entry) => entry.state.status === "failed" && !entry.origin?.asksAgain,
		);
		if (broken?.origin) {
			return `"${broken.filename}" can't come along. Remove it before sending.`;
		}
		if (broken) {
			return `"${broken.filename}" is not attached. Try it again or remove it before sending.`;
		}
		return undefined;
	};

	private set(owner: DraftFiles, next: Entry[]): void {
		owner.entries = next;
		for (const composer of owner.shownBy) composer.show();
	}

	private show(): void {
		this.snapshot = this.entries.map(({ key, filename, sizeBytes, state }) => ({
			key,
			filename,
			sizeBytes,
			state,
		}));
		for (const listener of this.listeners) listener();
	}

	private patch(owner: DraftFiles, key: string, change: Partial<Entry>): void {
		if (!owner.entries.some((entry) => entry.key === key)) return;
		this.set(
			owner,
			owner.entries.map((entry) =>
				entry.key === key
					? {
							...entry,
							...change,
							...(entry.hasLostPlace && { state: entry.state }),
						}
					: entry,
			),
		);
	}

	/**
	 * Another editor has the text now, and it knows no place for a picture without
	 * an address. Stored after this, the picture would go out as a loose file.
	 */
	losePlaces = (): void => {
		for (const { key, placement, state, filename } of this.entries) {
			const isSettled =
				state.status === "attached" ||
				(state.status === "failed" && !state.retryable);
			if (!placement || isSettled) continue;
			this.open.inFlight.get(key)?.abort();
			this.patch(this.open, key, {
				state: unfinished(filename),
				placement: null,
				hasLostPlace: true,
			});
		}
	};

	/** Whether every file of the original is on the draft or was taken out. */
	hasAll = (files: readonly OriginalFile[]): boolean =>
		files.every(
			({ partPath }) =>
				this.open.draft.takenOut.has(partPath) ||
				this.entries.some(
					({ origin, state }) =>
						origin?.partPath === partPath && state.status === "attached",
				),
		);

	/** The files of the original that this draft can't have. */
	refused = (): ComposeAttachmentItem[] =>
		this.entries.filter(
			({ origin, state }) =>
				origin && !origin.asksAgain && state.status === "failed",
		);

	leaveOutRefused = (): void => {
		for (const { key } of this.refused()) void this.remove(key);
	};

	/**
	 * Lists the files of the mail that is forwarded, and adds them once there is a
	 * draft. A draft that is opened again halfway has some of them already: the id
	 * of a copy says which part it is.
	 */
	bring = (
		messageId: string | undefined,
		files: readonly OriginalFile[],
	): void => {
		const { draft } = this.open;
		this.open.originalId = messageId ?? this.open.originalId;
		const wanted = files.filter(
			({ partPath }) => !draft.takenOut.has(partPath),
		);
		const listed = this.entries.filter(
			({ origin, state }) =>
				state.status !== "waiting" ||
				wanted.some(({ partPath }) => partPath === origin?.partPath),
		);
		if (!messageId || wanted.length === 0) {
			if (listed.length < this.entries.length) this.set(this.open, listed);
			return;
		}
		for (const file of wanted) {
			const { partPath, ...shown } = file;
			if (listed.some(({ origin }) => origin?.partPath === partPath)) continue;
			const origin = { messageId, partPath, asksAgain: false };
			const copyId =
				draft.id && copiedAttachmentId(draft.id, messageId, partPath);
			const at = listed.findIndex(({ serverId }) => serverId === copyId);
			const held = copyId ? listed[at] : undefined;
			if (held) {
				const isThere = held.state.status === "attached";
				listed[at] = { ...held, origin, state: isThere ? ATTACHED : WAITING };
				continue;
			}
			listed.push({
				...shown,
				key: `original-${partPath}`,
				serverId: null,
				origin,
				file: null,
				placement: null,
				contentId: null,
				contentUrl: null,
				state: WAITING,
			});
		}
		this.set(this.open, listed);
		void this.addWaiting(this.open);
	};

	/**
	 * One at a time, so the server holds one file. Once the composer is closed it goes
	 * on only for a Send: whoever opens the draft again adds what is still to come,
	 * and can take a file out that this run would add.
	 */
	private addWaiting = (owner: DraftFiles): Promise<void> => {
		owner.copies ??= this.copyInTurn(owner).finally(() => {
			owner.copies = undefined;
		});
		return owner.copies;
	};

	private copyInTurn = async (owner: DraftFiles): Promise<void> => {
		const { draft } = owner;
		for (;;) {
			const outboxMessageId = await settledDraftId(draft);
			if (!outboxMessageId || draft.isClosed || draft.isGone) return;
			if (draft.shownIn === 0 && !draft.isBeingSent) return;
			const next = owner.entries.find(
				(entry) =>
					entry.state.status === "waiting" && !isTakenOut(owner, entry),
			);
			if (!next?.origin) return;
			const copy = this.copy(owner, next.key, next.origin, outboxMessageId);
			owner.copying = {
				key: next.key,
				answered: copy.then(() => undefined),
			};
			draft.files = Promise.allSettled([draft.files, copy]);
			copiesAnswered.set(
				outboxMessageId,
				Promise.all([copiesAnswered.get(outboxMessageId), copy]),
			);
			const isAnswered = await copy;
			owner.copying = undefined;
			// The next one would get no answer either.
			if (!isAnswered) return;
		}
	};

	private copy = async (
		owner: DraftFiles,
		key: string,
		origin: Origin,
		outboxMessageId: string,
	): Promise<boolean> => {
		const { messageId, partPath } = origin;
		// An answer that gets lost can leave the file on the draft.
		this.patch(owner, key, {
			serverId: copiedAttachmentId(outboxMessageId, messageId, partPath),
			state: ADDING,
		});
		return this.deps
			.transport()
			.copy(outboxMessageId, messageId, partPath)
			.then(
				(attachment) => {
					const {
						key: _key,
						origin: _origin,
						...stored
					} = fromServer(attachment);
					this.patch(owner, key, {
						...stored,
						origin: { ...origin, asksAgain: false },
					});
					return true;
				},
				async (error: unknown) => {
					// Then nothing is wrong with the file.
					if (
						isNotFound(error) &&
						(await this.deps.isDraftGone(outboxMessageId))
					) {
						this.patch(owner, key, { state: WAITING });
						updateOpenDraft(owner.draft, { isGone: true });
						return false;
					}
					const filename =
						owner.entries.find((entry) => entry.key === key)?.filename ?? "";
					const { state, asksAgain } = copyRefusal(filename, error);
					this.patch(owner, key, {
						state,
						origin: { ...origin, asksAgain },
						...(!asksAgain && { serverId: null }),
					});
					return !asksAgain;
				},
			);
	};

	private askAgain(owner: DraftFiles, isWanted: (entry: Entry) => boolean) {
		for (const entry of owner.entries) {
			if (entry.origin && entry.state.status === "failed" && isWanted(entry))
				this.patch(owner, entry.key, { state: WAITING });
		}
		return this.addWaiting(owner);
	}

	/**
	 * For Send: adds what is still to come, also what got no answer before. Answers
	 * with the reason why the message can't go out yet.
	 */
	addAll = async (
		draft: OpenDraft,
	): Promise<{ reason: string; asksAgain: boolean } | undefined> => {
		const owner = filesOf.get(draft);
		if (!owner) return undefined;
		await owner.copies;
		await this.askAgain(owner, ({ origin }) => origin?.asksAgain === true);
		while (owner.removing.size > 0) await owner.dropped;
		const missing = owner.entries.find(
			(entry) =>
				!isTakenOut(owner, entry) &&
				(entry.state.status === "failed" ||
					(entry.origin && entry.state.status !== "attached")),
		);
		if (!missing) {
			// A copy that was asked for before the draft was closed can land after its
			// file was taken out. A mail that may be sent is not written to.
			if (draft.takenOut.size === 0 || draft.mayBeSent) return undefined;
			await copiesAnswered.get(draft.id ?? "");
			const failure = await this.syncKept(owner);
			return failure
				? { reason: plainReason(failure), asksAgain: true }
				: undefined;
		}
		return {
			reason:
				missing.state.status === "failed"
					? missing.state.reason
					: `"${missing.filename}" isn't added yet.`,
			asksAgain: missing.origin?.asksAgain ?? false,
		};
	};

	private reserve(
		{ reservationsInFlight }: DraftFiles,
		outboxMessageId: string,
		file: File,
	): { minted: Promise<MintedAttachment>; settle: () => void } {
		let settle = () => {};
		const slot = new Promise<void>((resolve) => {
			settle = () => {
				reservationsInFlight.delete(slot);
				resolve();
			};
		});
		reservationsInFlight.add(slot);
		return {
			minted: this.deps.transport().mint(outboxMessageId, file),
			settle,
		};
	}

	/** Keep maintenance independent of the PUT's authoritative outcome. */
	private async putWithRenewal(
		transport: AttachmentTransport,
		outboxMessageId: string,
		reservation: MintedAttachment,
		file: File,
		signal: AbortSignal,
	): Promise<void> {
		const maintenance = new AbortController();
		const renewalSignal = AbortSignal.any([signal, maintenance.signal]);
		let timer: ReturnType<typeof setTimeout> | undefined;
		const cancel = () => clearTimeout(timer);
		renewalSignal.addEventListener("abort", cancel, { once: true });
		const schedule = (current: MintedAttachment): void => {
			if (renewalSignal.aborted) return;
			timer = setTimeout(
				() => {
					void transport
						.renew(
							outboxMessageId,
							reservation.outboxAttachmentId,
							renewalSignal,
						)
						.then(schedule, () => {
							// Stop maintenance on refusal; the PUT can still succeed.
							// A failed PUT renews explicitly before its one retry.
						});
				},
				Math.max(0, current.uploadExpiresAt * 1000 - Date.now() - 60_000),
			);
		};
		schedule(reservation);
		try {
			await transport.put(reservation.uploadUrl, file, signal);
		} finally {
			maintenance.abort();
			renewalSignal.removeEventListener("abort", cancel);
		}
	}

	private async transfer(
		transport: AttachmentTransport,
		outboxMessageId: string,
		minted: MintedAttachment,
		file: File,
		signal: AbortSignal,
	): Promise<void> {
		const renew = () =>
			transport.renew(outboxMessageId, minted.outboxAttachmentId, signal);
		let reservation = minted;
		if (reservation.uploadExpiresAt * 1000 - Date.now() <= 60_000) {
			reservation = await renew();
		}
		if (signal.aborted) return;
		try {
			await this.putWithRenewal(
				transport,
				outboxMessageId,
				reservation,
				file,
				signal,
			);
		} catch (error) {
			const status = getErrorStatus(error);
			if (signal.aborted || (status !== 403 && status !== 409)) throw error;
			reservation = await renew();
			if (signal.aborted) return;
			await this.putWithRenewal(
				transport,
				outboxMessageId,
				reservation,
				file,
				signal,
			);
		}
	}

	private upload = async (
		owner: DraftFiles,
		key: string,
		file: File,
		outboxMessageId: string,
		signal: AbortSignal,
	): Promise<void> => {
		if (signal.aborted) return;
		const transport = this.deps.transport();
		const { minted: minting, settle } = this.reserve(
			owner,
			outboxMessageId,
			file,
		);
		const minted = await minting.catch((error: unknown) => {
			this.patch(owner, key, { state: refusalOf(file.name, error) });
			return null;
		});
		if (minted !== null && signal.aborted) {
			const serverId = minted.outboxAttachmentId;
			owner.takenOff.add(serverId);
			const removed = owner.removing.get(key);
			if (removed) owner.removing.set(key, { ...removed, serverId });
		}
		if (minted !== null) {
			this.patch(owner, key, {
				serverId: minted.outboxAttachmentId,
				filename: minted.filename,
				contentId: minted.contentId,
				contentType: minted.contentType,
			});
		}
		settle();
		if (minted === null || signal.aborted) return;

		const putFailure = await this.transfer(
			transport,
			outboxMessageId,
			minted,
			file,
			signal,
		).then(
			() => null,
			(error: unknown) => formatErrorDetail(error) ?? "the connection dropped",
		);
		if (signal.aborted) return;
		if (putFailure !== null) {
			this.patch(owner, key, {
				state: failed(
					`"${minted.filename}" did not finish uploading: ${putFailure}. Try again.`,
					true,
				),
			});
			return;
		}

		const completed = await transport
			.complete(outboxMessageId, minted.outboxAttachmentId)
			.catch((error: unknown) => {
				this.patch(owner, key, {
					state: refusalOf(minted.filename, error),
				});
				return null;
			});
		if (completed === null || signal.aborted) return;
		this.patch(owner, key, {
			state: ATTACHED,
			contentUrl: completed.contentUrl,
		});
		owner.entries
			.find((entry) => entry.key === key)
			?.placement?.stored(file, minted.contentId);
	};

	private settleFailure(owner: DraftFiles, key: string, file: File): void {
		const entry = owner.entries.find((candidate) => candidate.key === key);
		if (entry?.state.status === "failed") entry.placement?.failed(file);
	}

	private run = async (
		owner: DraftFiles,
		key: string,
		file: File,
		savedId: string,
		signal: AbortSignal,
	): Promise<void> => {
		const { draft } = owner;
		// One of these can give it another id, or say which files it keeps.
		let done: Promise<void> | undefined;
		while (done !== draft.writes) {
			done = draft.writes;
			await done;
		}
		const outboxMessageId = draft.id ?? savedId;
		const upload = this.upload(owner, key, file, outboxMessageId, signal);
		draft.files = Promise.allSettled([draft.files, upload]);
		await upload;
		if (owner.inFlight.get(key)?.signal === signal) owner.inFlight.delete(key);
		this.settleFailure(owner, key, file);
	};

	/**
	 * Tell the server what the draft keeps, once no reservation is still out.
	 * Answers whether the server took it.
	 */
	private syncKept = async (owner: DraftFiles): Promise<unknown> => {
		while (owner.reservationsInFlight.size > 0) {
			await Promise.all([...owner.reservationsInFlight]);
		}
		if (owner.nextKeep) return owner.nextKeep;
		const kept = settledDraftId(owner.draft).then((outboxMessageId) => {
			owner.nextKeep = undefined;
			if (outboxMessageId === undefined) return null;
			const signal = AbortSignal.timeout(KEEP_DEADLINE_MS);
			return this.keep(owner, outboxMessageId, signal, KEEP_WAITS_MS).then(
				() => null,
				(error: unknown) => {
					if (isNotFound(error)) updateOpenDraft(owner.draft, { isGone: true });
					if (signal.aborted) return new Error("it took too long");
					return error ?? new Error("the request failed");
				},
			);
		});
		owner.nextKeep = kept;
		holdWrites(owner.draft, kept);
		return kept;
	};

	/**
	 * A draft that changed between the read and the write is read again: the list
	 * would drop what came in between.
	 */
	private keep = async (
		owner: DraftFiles,
		outboxMessageId: string,
		signal: AbortSignal,
		[wait, ...waits]: readonly number[],
	): Promise<void> => {
		const transport = this.deps.transport();
		const { attachments, updatedAt } = await transport.read(
			outboxMessageId,
			signal,
		);
		const ids = this.keptIds(owner, outboxMessageId, attachments);
		await transport
			.keep(outboxMessageId, ids, updatedAt, signal)
			.catch(async (error: unknown) => {
				if (getErrorStatus(error) !== 412 || wait === undefined) throw error;
				await abortableDelay(wait, signal);
				return this.keep(owner, outboxMessageId, signal, waits);
			});
	};

	private keptIds = (
		owner: DraftFiles,
		outboxMessageId: string,
		onServer: readonly RemitImapOutboxAttachmentResponse[],
	): string[] => {
		const { draft, entries, originalId, takenOff } = owner;
		const copyOf = (messageId: string, partPath: string) =>
			copiedAttachmentId(outboxMessageId, messageId, partPath);
		const isOut = new Set(takenOff);
		// Another composer of this draft can have taken these out.
		if (originalId)
			for (const partPath of draft.takenOut)
				isOut.add(copyOf(originalId, partPath));
		const here = entries.flatMap((entry) => {
			const { serverId, origin } = entry;
			if (isTakenOut(owner, entry)) return [];
			// Its copy can be under way, or come before this is answered.
			if (serverId === null && origin)
				return copyOf(origin.messageId, origin.partPath);
			return serverId ?? [];
		});
		const others = onServer
			.map(({ outboxAttachmentId }) => outboxAttachmentId)
			.filter((id) => !isOut.has(id));
		return [...new Set([...others, ...here])];
	};

	/** Whoever opens the draft meanwhile goes on with these files, and an app update waits. */
	private underWay = (
		{ draft }: DraftFiles,
		change: Promise<void>,
	): Promise<void> => {
		draft.fileChanges += 1;
		return holdUpdates(() =>
			change.finally(() => {
				draft.fileChanges -= 1;
			}),
		);
	};

	attach = (files: File[], placement?: AttachmentPlacement): Promise<void> =>
		this.underWay(this.open, this.attachTo(this.open, files, placement));

	private attachTo = async (
		owner: DraftFiles,
		files: File[],
		placement: AttachmentPlacement | undefined,
	): Promise<void> => {
		const added = files.map((file) => {
			nextKey += 1;
			const entry: Entry = {
				key: `local-${nextKey}`,
				serverId: null,
				origin: null,
				file,
				placement: placement ?? null,
				contentId: null,
				contentType: file.type || "application/octet-stream",
				contentUrl: null,
				filename: file.name,
				sizeBytes: file.size,
				state: UPLOADING,
			};
			const controller = new AbortController();
			owner.inFlight.set(entry.key, controller);
			return { entry, file, signal: controller.signal };
		});
		this.set(owner, [...owner.entries, ...added.map(({ entry }) => entry)]);

		const draft = await this.deps.ensureDraft();
		if (draft.outcome === "refused") {
			for (const { entry, file } of added) {
				owner.inFlight.delete(entry.key);
				this.patch(owner, entry.key, {
					state: failed(draft.reason, true),
				});
				this.settleFailure(owner, entry.key, file);
			}
			return;
		}

		await Promise.all(
			added.map(({ entry, file, signal }) =>
				this.run(owner, entry.key, file, draft.outboxMessageId, signal),
			),
		);
	};

	retry = async (key: string): Promise<void> => {
		const owner = this.open;
		const entry = owner.entries.find((candidate) => candidate.key === key);
		if (entry?.origin) {
			const isAsked = entry.origin.asksAgain;
			await this.askAgain(
				owner,
				(other) => other === entry || (isAsked && !!other.origin?.asksAgain),
			);
			return;
		}
		if (!entry || entry.file === null || owner.inFlight.has(key)) return;
		await this.underWay(owner, this.uploadAgain(owner, entry, entry.file));
	};

	private uploadAgain = async (
		owner: DraftFiles,
		{ key, serverId }: Entry,
		file: File,
	): Promise<void> => {
		const controller = new AbortController();
		owner.inFlight.set(key, controller);
		this.patch(owner, key, { state: UPLOADING, serverId: null });

		const draft = await this.deps.ensureDraft();
		if (draft.outcome === "refused") {
			owner.inFlight.delete(key);
			this.patch(owner, key, { state: failed(draft.reason, true) });
			return;
		}

		if (serverId !== null) {
			owner.takenOff.add(serverId);
			const failure = await this.syncKept(owner);
			if (failure !== null) {
				owner.inFlight.delete(key);
				this.patch(owner, key, {
					serverId,
					state: refusalOf(file.name, failure),
				});
				return;
			}
		}

		await this.run(owner, key, file, draft.outboxMessageId, controller.signal);
	};

	remove = (key: string): Promise<void> => {
		const owner = this.open;
		const removal = this.underWay(owner, this.takeOff(owner, key));
		owner.dropped = Promise.all([owner.dropped, removal]);
		// The others waited behind it.
		return removal.then(() => this.addWaiting(owner));
	};

	private takeOff = async (owner: DraftFiles, key: string): Promise<void> => {
		const entry = owner.entries.find((candidate) => candidate.key === key);
		if (!entry) return;
		if (entry.origin) {
			const { id, takenOut } = owner.draft;
			takenOut.add(entry.origin.partPath);
			if (id) writeTakenOut(id, takenOut);
		}
		const uploading = owner.inFlight.get(key);
		if (entry.serverId !== null) owner.takenOff.add(entry.serverId);
		this.set(
			owner,
			owner.entries.filter((candidate) => candidate.key !== key),
		);
		if (uploading) {
			owner.inFlight.delete(key);
			uploading.abort();
		}
		if (entry.serverId === null && !uploading) return;

		// Until the server has dropped it the file is still on the draft, and a
		// Send pressed in that window would carry it.
		owner.removing.set(key, entry);
		this.set(owner, owner.entries);
		// A copy that lands after the list went out would be back on the draft.
		if (owner.copying?.key === key) await owner.copying.answered;
		const failure = await this.syncKept(owner);
		const serverId = owner.removing.get(key)?.serverId ?? null;
		owner.removing.delete(key);
		this.set(owner, owner.entries);
		if (failure === null) {
			if (owner !== this.open) return;
			if (entry.contentId === null) return;
			for (const listener of this.removedListeners) listener(entry.contentId);
			return;
		}
		if (serverId === null || owner.draft.isGone) return;
		this.set(owner, [
			...owner.entries,
			{
				...entry,
				serverId,
				origin: null,
				file: null,
				state: failed(
					`"${entry.filename}" could not be removed: ${formatErrorDetail(failure) ?? "the request failed"}. It may still be on the draft — remove it again.`,
					false,
				),
			},
		]);
	};

	/**
	 * What the server has, with what is still on its way there from here. A file that
	 * was attached here and isn't on the server any more was removed somewhere else.
	 */
	load = (attachments: readonly RemitImapOutboxAttachmentResponse[]): void => {
		this.loaded = true;
		const owner = this.open;
		const removing = new Set(
			[...owner.removing.values()].map(({ serverId }) => serverId),
		);
		const isUnknown = ({
			outboxAttachmentId: id,
			state,
		}: RemitImapOutboxAttachmentResponse) =>
			state === "Pending" &&
			!owner.takenOff.has(id) &&
			!owner.entries.some(({ serverId }) => serverId === id);
		// An upload from here has no id until its reservation is answered. Until then
		// an unfinished file on the server can be one that has its row already.
		const unclear =
			owner.reservationsInFlight.size > 0 ? attachments.filter(isUnknown) : [];
		if (unclear.length > 0)
			void Promise.all(owner.reservationsInFlight).then(() =>
				this.set(owner, [
					...owner.entries,
					...unclear.filter(isUnknown).map(fromServer),
				]),
			);
		const kept = attachments.filter(
			(attachment) =>
				!removing.has(attachment.outboxAttachmentId) &&
				!unclear.includes(attachment),
		);
		const listed = new Set(
			kept.map((attachment) => attachment.outboxAttachmentId),
		);
		const onTheirWay = this.entries.filter(
			(entry) =>
				(entry.file !== null || entry.origin !== null) &&
				entry.state.status !== "attached" &&
				(entry.serverId === null || !listed.has(entry.serverId)),
		);
		this.set(this.open, [
			...kept.map((attachment) => {
				const here = this.entries.find(
					({ serverId }) => serverId === attachment.outboxAttachmentId,
				);
				if (here?.file && here.state.status !== "attached") return here;
				const stored = fromServer(attachment);
				return here && stored.state === ATTACHED
					? { ...stored, key: here.key, origin: here.origin }
					: (here?.origin && here) || stored;
			}),
			...onTheirWay,
		]);
	};

	/** Another draft is open now. An upload to the one before goes on. */
	reset = (): void => {
		this.losePlaces();
		this.open.shownBy.delete(this);
		this.loaded = false;
		this.open = this.filesOfOpenDraft();
		this.show();
	};
}
