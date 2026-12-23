import type {
	RemitImapOutboxAttachmentRejectionReason,
	RemitImapOutboxAttachmentResponse,
} from "@remit/api-http-client/types.gen.ts";
import type { ComposeAttachmentItem, ComposeAttachmentState } from "@remit/ui";
import { formatErrorDetail } from "../components/ui/error-banners";
import { ApiError } from "./api";
import { getErrorStatus } from "./error-classifier";
import { type OpenDraft, settledDraftId } from "./open-draft";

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

/** The requests that place and retain a file on a draft. Each throws on failure. */
export interface AttachmentTransport {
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
	keep: (outboxMessageId: string, attachmentIds: string[]) => Promise<void>;
}

export interface ComposeAttachmentControllerDeps {
	transport: () => AttachmentTransport;
	ensureDraft: () => Promise<DraftForAttachment>;
	openDraft: () => OpenDraft;
}

interface Entry extends ComposeAttachmentItem {
	serverId: string | null;
	file: File | null;
	placement: AttachmentPlacement | null;
	contentId: string | null;
	contentType: string;
	contentUrl: string | null;
}

/**
 * The files of one draft. A request about them goes to that draft, and one that
 * is opened again has the same files, so what is still under way counts them.
 */
interface DraftFiles {
	draft: OpenDraft;
	entries: Entry[];
	/** Off the screen, and on the draft until the server has dropped them. */
	removing: Map<string, Entry>;
}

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

const UPLOADING: ComposeAttachmentState = { status: "uploading" };
const ATTACHED: ComposeAttachmentState = { status: "attached" };

const failed = (
	reason: string,
	retryable: boolean,
): ComposeAttachmentState => ({
	status: "failed",
	reason,
	retryable,
});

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

const fromServer = (attachment: RemitImapOutboxAttachmentResponse): Entry => ({
	key: attachment.outboxAttachmentId,
	serverId: attachment.outboxAttachmentId,
	file: null,
	placement: null,
	contentId: attachment.contentId,
	contentType: attachment.contentType,
	contentUrl: attachment.contentUrl,
	filename: attachment.filename,
	sizeBytes: attachment.sizeBytes,
	state:
		attachment.state === "Stored"
			? ATTACHED
			: failed(
					`"${attachment.filename}" did not finish uploading. Remove it and attach it again.`,
					false,
				),
});

/**
 * The files on the draft being written, and the requests that put each one
 * there: reserve room, upload the bytes, confirm them.
 *
 * What the draft keeps is stated to the server as a whole list, so a removal
 * waits for every reservation still in flight: a list sent before one comes
 * back would not name it, and the server would drop a file the writer kept.
 * A file removed mid-upload is left out of that list once its reservation
 * lands, which is what takes it off the draft — pulling the row alone would
 * leave the upload to finish and the file to go out unseen.
 */
export class ComposeAttachmentController {
	private readonly filesOf = new WeakMap<OpenDraft, DraftFiles>();
	private open: DraftFiles;
	private snapshot: ComposeAttachmentItem[] = [];
	private readonly listeners = new Set<() => void>();
	private nextKey = 0;
	private readonly reservationsInFlight = new Set<Promise<void>>();
	private readonly inFlight = new Map<string, AbortController>();
	private readonly mintedAfterRemoval = new Map<string, string>();
	private readonly removedListeners = new Set<(contentId: string) => void>();
	private loaded = false;

	constructor(private readonly deps: ComposeAttachmentControllerDeps) {
		this.open = this.filesOfOpenDraft();
	}

	private filesOfOpenDraft(): DraftFiles {
		const draft = this.deps.openDraft();
		const files = this.filesOf.get(draft) ?? {
			draft,
			entries: [],
			removing: new Map(),
		};
		this.filesOf.set(draft, files);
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
		this.entries.some((entry) => entry.state.status === "uploading");

	blockingReason = (): string | undefined => {
		const [removing] = this.open.removing.values();
		if (removing) return `Removing "${removing.filename}"…`;
		const uploading = this.entries.find(
			(entry) => entry.state.status === "uploading",
		);
		if (uploading) return `"${uploading.filename}" is still uploading.`;
		const broken = this.entries.find(
			(entry) => entry.state.status === "failed",
		);
		if (broken) {
			return `"${broken.filename}" is not attached. Try it again or remove it before sending.`;
		}
		return undefined;
	};

	private set(next: Entry[]): void {
		this.open.entries = next;
		this.snapshot = next.map(({ key, filename, sizeBytes, state }) => ({
			key,
			filename,
			sizeBytes,
			state,
		}));
		for (const listener of this.listeners) listener();
	}

	private patch(owner: DraftFiles, key: string, change: Partial<Entry>): void {
		if (owner !== this.open) return;
		if (!this.entries.some((entry) => entry.key === key)) return;
		this.set(
			this.entries.map((entry) =>
				entry.key === key ? { ...entry, ...change } : entry,
			),
		);
	}

	private reserve(
		outboxMessageId: string,
		file: File,
	): { minted: Promise<MintedAttachment>; settle: () => void } {
		let settle = () => {};
		const slot = new Promise<void>((resolve) => {
			settle = () => {
				this.reservationsInFlight.delete(slot);
				resolve();
			};
		});
		this.reservationsInFlight.add(slot);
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
		const { minted: minting, settle } = this.reserve(outboxMessageId, file);
		const minted = await minting.catch((error: unknown) => {
			this.patch(owner, key, { state: refusalOf(file.name, error) });
			return null;
		});
		if (minted !== null && signal.aborted) {
			this.mintedAfterRemoval.set(key, minted.outboxAttachmentId);
		}
		if (minted !== null && !signal.aborted) {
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
		if (owner !== this.open) return;
		this.entries
			.find((entry) => entry.key === key)
			?.placement?.stored(file, minted.contentId);
	};

	private settleFailure(owner: DraftFiles, key: string, file: File): void {
		if (owner !== this.open) return;
		const entry = this.entries.find((candidate) => candidate.key === key);
		if (entry?.state.status === "failed") entry.placement?.failed(file);
	}

	private run = async (
		owner: DraftFiles,
		key: string,
		file: File,
		outboxMessageId: string,
		signal: AbortSignal,
	): Promise<void> => {
		await this.upload(owner, key, file, outboxMessageId, signal);
		if (this.inFlight.get(key)?.signal === signal) this.inFlight.delete(key);
		this.settleFailure(owner, key, file);
	};

	/**
	 * Tell the server what the draft keeps, once no reservation is still out.
	 * Answers whether the server took it.
	 */
	private syncKept = async (draft: DraftFiles): Promise<unknown> => {
		while (this.reservationsInFlight.size > 0) {
			await Promise.all([...this.reservationsInFlight]);
		}
		const outboxMessageId = await settledDraftId(draft.draft);
		if (outboxMessageId === undefined) return null;
		return this.deps
			.transport()
			.keep(
				outboxMessageId,
				draft.entries.flatMap((entry) =>
					entry.serverId === null ? [] : [entry.serverId],
				),
			)
			.then(
				() => null,
				(error: unknown) => error ?? new Error("the request failed"),
			);
	};

	attach = async (
		files: File[],
		placement?: AttachmentPlacement,
	): Promise<void> => {
		const owner = this.open;
		const added = files.map((file) => {
			this.nextKey += 1;
			const entry: Entry = {
				key: `local-${this.nextKey}`,
				serverId: null,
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
			this.inFlight.set(entry.key, controller);
			return { entry, file, signal: controller.signal };
		});
		this.set([...this.entries, ...added.map(({ entry }) => entry)]);

		const draft = await this.deps.ensureDraft();
		if (draft.outcome === "refused") {
			for (const { entry, file } of added) {
				this.inFlight.delete(entry.key);
				this.patch(owner, entry.key, {
					state: failed(draft.reason, true),
				});
				this.settleFailure(owner, entry.key, file);
			}
			return;
		}
		if (owner !== this.open) return;

		await Promise.all(
			added.map(({ entry, file, signal }) =>
				this.run(owner, entry.key, file, draft.outboxMessageId, signal),
			),
		);
	};

	retry = async (key: string): Promise<void> => {
		const entry = this.entries.find((candidate) => candidate.key === key);
		if (!entry || entry.file === null || this.inFlight.has(key)) return;
		const file = entry.file;
		const owner = this.open;
		const controller = new AbortController();
		this.inFlight.set(key, controller);
		this.patch(owner, key, { state: UPLOADING, serverId: null });

		const draft = await this.deps.ensureDraft();
		if (draft.outcome === "refused") {
			this.inFlight.delete(key);
			this.patch(owner, key, { state: failed(draft.reason, true) });
			return;
		}

		if (entry.serverId !== null) {
			const failure = await this.syncKept(owner);
			if (failure !== null) {
				this.inFlight.delete(key);
				this.patch(owner, key, {
					serverId: entry.serverId,
					state: refusalOf(file.name, failure),
				});
				return;
			}
		}

		await this.run(owner, key, file, draft.outboxMessageId, controller.signal);
	};

	remove = async (key: string): Promise<void> => {
		const entry = this.entries.find((candidate) => candidate.key === key);
		if (!entry) return;
		const owner = this.open;
		const uploading = this.inFlight.get(key);
		this.set(this.entries.filter((candidate) => candidate.key !== key));
		if (uploading) {
			this.inFlight.delete(key);
			uploading.abort();
		}
		if (entry.serverId === null && !uploading) return;

		// Until the server has dropped it the file is still on the draft, and a
		// Send pressed in that window would carry it.
		owner.removing.set(key, entry);
		this.set(this.entries);
		const failure = await this.syncKept(owner);
		owner.removing.delete(key);
		this.set(this.entries);
		const serverId = entry.serverId ?? this.mintedAfterRemoval.get(key) ?? null;
		this.mintedAfterRemoval.delete(key);
		if (owner !== this.open) return;
		if (failure === null) {
			if (entry.contentId === null) return;
			for (const listener of this.removedListeners) listener(entry.contentId);
			return;
		}
		if (serverId === null) return;
		this.set([
			...this.entries,
			{
				...entry,
				serverId,
				file: null,
				state: failed(
					`"${entry.filename}" could not be removed: ${formatErrorDetail(failure) ?? "the request failed"}. It is still on the draft — remove it again.`,
					false,
				),
			},
		]);
	};

	load = (attachments: readonly RemitImapOutboxAttachmentResponse[]): void => {
		this.loaded = true;
		const removing = new Set(
			[...this.open.removing].map(
				([key, entry]) => entry.serverId ?? this.mintedAfterRemoval.get(key),
			),
		);
		const kept = attachments.filter(
			(attachment) => !removing.has(attachment.outboxAttachmentId),
		);
		const listed = new Set(
			kept.map((attachment) => attachment.outboxAttachmentId),
		);
		const attachedHere = this.entries.filter(
			(entry) =>
				entry.file !== null &&
				(entry.serverId === null || !listed.has(entry.serverId)),
		);
		this.set([
			...kept.map(
				(attachment) =>
					this.entries.find(
						(entry) =>
							entry.serverId === attachment.outboxAttachmentId &&
							entry.file !== null,
					) ?? fromServer(attachment),
			),
			...attachedHere,
		]);
	};

	/**
	 * Another draft is open now. An upload to the one before is given up, and
	 * what the server has of that one is read again when it is opened.
	 */
	reset = (): void => {
		for (const controller of this.inFlight.values()) controller.abort();
		this.inFlight.clear();
		this.open.entries = this.entries
			.filter((entry) => entry.state.status !== "uploading")
			.map((entry) => ({ ...entry, file: null }));
		this.loaded = false;
		this.open = this.filesOfOpenDraft();
		this.set(this.entries);
	};
}
