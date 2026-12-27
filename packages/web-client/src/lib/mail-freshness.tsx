import { syncOperationsGetSyncStatusOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAccountResponse,
	RemitImapAccountSyncStatusResponse,
	RemitImapMailboxSyncProgress,
	RemitImapSidebarFolderRow,
} from "@remit/api-http-client/types.gen.ts";
import type { NavMailboxRole } from "@remit/ui";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { useErrorBanners } from "../components/ui/error-banner-context";
import { buildMutationErrorBanner } from "../components/ui/error-banners";
import { POLL_MS } from "../hooks/useInitialSyncProgress";
import { useStaleAccountSync } from "../hooks/useStaleAccountSync";
import { configOptions } from "./config-options";
import {
	isHotSyncWindowActive,
	subscribeHotSyncWindow,
} from "./hot-sync-window";
import { useMailContext } from "./mail-context";
import type { ResultFolderIndex } from "./result-folder";
import { invalidateSidebar, sidebarOptions } from "./sidebar";
import { SYNC_ROUND_ERROR, SyncRoundTracker } from "./sync-round-tracker";
import {
	invalidateThreadListQueries,
	OPEN_THREAD,
	threadListCacheKeys,
} from "./thread-list-cache";

/**
 * How often the background poll re-reads each open account's sync status.
 * `getSyncStatus` is a DDB read with no IMAP call and no queue write (see
 * typespec Sync Operations), so this is the cheap side of the refresh
 * feature — the once-a-minute check that decides whether anything is worth
 * surfacing, never a refetch of a list's content itself.
 */
export const FRESHNESS_POLL_MS = 60_000;
const REFRESH_POLL_MS = 2000;

/** The next round runs by itself, so fewer failed ones in a row are not worth a word. */
const KEEPS_FAILING = 3;

/**
 * Whether the server still has to read a new account's inbox, which it does once
 * it has all the folders. Nothing of the account can be on screen before that.
 */
const awaitsFirstMail = ({
	syncPhase,
	mailboxes,
}: RemitImapAccountSyncStatusResponse): boolean =>
	syncPhase !== "syncing_others" &&
	syncPhase !== "complete" &&
	syncPhase !== "error" &&
	!mailboxes?.some(
		({ fullPath, lastSyncedAt }) =>
			fullPath.toUpperCase() === "INBOX" && lastSyncedAt !== undefined,
	);

const statusPollMs = ({
	state: { data },
}: {
	state: { data?: RemitImapAccountSyncStatusResponse };
}): number => {
	if (isHotSyncWindowActive()) return REFRESH_POLL_MS;
	return data && awaitsFirstMail(data) ? POLL_MS : FRESHNESS_POLL_MS;
};

/**
 * Roles whose own new messages are the user's doing, not an arrival: sending
 * appends to Sent, deleting or archiving appends to Trash/Archive, and a Draft
 * is an autosave. Counting any of these as "new mail" would light the dot on a
 * message the user just moved themselves. Junk is kept in — spam is still an
 * arrival, just an unwanted one — and a mailbox with no resolved role (a
 * custom folder, or one a filter files mail into directly) is never excluded.
 */
const EXCLUDED_GROWTH_ROLES: ReadonlySet<NavMailboxRole> = new Set([
	"sent",
	"drafts",
	"trash",
	"archive",
]);

/**
 * Each watched mailbox's highest UID. A total cannot answer "did mail arrive":
 * a message landing in the round that another one leaves nets to zero, so the
 * arrival was invisible (#771). The read model widens that window, because a
 * local delete does not decrement the stored count — only the next sync does,
 * and that same sync carries the arrival. The highest UID only moves up, so it
 * names the arrival on its own.
 */
type MailboxHighWaterMarks = ReadonlyMap<string, number>;

export const highWaterMarksFrom = (
	mailboxes: readonly RemitImapMailboxSyncProgress[],
	resultFolderIndex: ResultFolderIndex,
): MailboxHighWaterMarks => {
	const marks = new Map<string, number>();
	for (const mailbox of mailboxes) {
		const role = resultFolderIndex.get(mailbox.mailboxId)?.role;
		if (role && EXCLUDED_GROWTH_ROLES.has(role)) continue;
		marks.set(mailbox.mailboxId, mailbox.highWaterMarkUid);
	}
	return marks;
};

/**
 * Which mailboxes took a UID above the highest one in the baseline. Pure so the
 * "did mail arrive" call is unit-testable without a DOM or a QueryClient. A
 * mailbox missing from the baseline (new folder, first-ever reading) counts
 * from zero rather than being skipped, so mail landing in a folder created
 * since the last look still counts as an arrival.
 */
export const grownMailboxIds = (
	baseline: MailboxHighWaterMarks,
	current: MailboxHighWaterMarks,
): string[] => {
	const grown: string[] = [];
	for (const [mailboxId, uid] of current) {
		if (uid > (baseline.get(mailboxId) ?? 0)) grown.push(mailboxId);
	}
	return grown;
};

/**
 * Whether the status answer and the sidebar's rows for one account disagree on
 * its folders. Both read the same columns of the same rows.
 *
 * A newly refused folder only drops out of `mailboxCountTotal`. A refused one is
 * not synced, so its stamp moves only once the mail server opens it again.
 */
const foldersDiffer = (
	rows: readonly Pick<
		RemitImapSidebarFolderRow,
		| "mailboxId"
		| "fullPath"
		| "highWaterMarkUid"
		| "lastMessageSyncAt"
		| "statusRefused"
	>[],
	{
		mailboxes,
		mailboxCountTotal,
	}: Pick<
		RemitImapAccountSyncStatusResponse,
		"mailboxes" | "mailboxCountTotal"
	>,
): boolean => {
	const rowOf = new Map(rows.map((row) => [row.mailboxId, row]));
	const openable = rows.filter((row) => !row.statusRefused).length;
	return (
		rows.length !== mailboxes.length ||
		openable !== (mailboxCountTotal ?? openable) ||
		mailboxes.some((mailbox) => {
			const row = rowOf.get(mailbox.mailboxId);
			return (
				row?.fullPath !== mailbox.fullPath ||
				row.highWaterMarkUid !== mailbox.highWaterMarkUid ||
				(row.statusRefused &&
					row.lastMessageSyncAt !== (mailbox.lastSyncedAt ?? 0))
			);
		})
	);
};

/**
 * What one status answer says of each folder's mail. Compared with an earlier
 * answer and never with a sidebar row, because a row's counts already include the
 * moves and read marks the mail server has yet to take.
 */
type FolderMail = Map<
	string,
	Pick<
		RemitImapMailboxSyncProgress,
		"messagesTotal" | "unseenCount" | "highWaterMarkUid"
	>
>;

const mailDiffers = (before: FolderMail, after: FolderMail): boolean =>
	[...after].some(([mailboxId, mail]) => {
		const earlier = before.get(mailboxId);
		return (
			earlier?.messagesTotal !== mail.messagesTotal ||
			earlier.unseenCount !== mail.unseenCount ||
			// Mail in and mail out can leave both counts as they were.
			earlier.highWaterMarkUid !== mail.highWaterMarkUid
		);
	});

/** What an account's next finished status answer is compared with. */
interface ComparedAnswer {
	/** The finished answer last compared. An unchanged one stays the same object. */
	answer?: RemitImapAccountSyncStatusResponse;
	finished: FolderMail;
	/**
	 * As of the last completed round. A failed attempt or a first batch can move a
	 * folder's counts and UID before all its mail is in, and the labels on the rest
	 * only count once the round completes.
	 */
	completed: FolderMail;
}

/** Whether any mailbox took a new message at all — the dot's own question. */
export const hasGrown = (
	baseline: MailboxHighWaterMarks,
	current: MailboxHighWaterMarks,
): boolean => grownMailboxIds(baseline, current).length > 0;

/** What the status answers reported and the lists have not been asked for yet. */
const nothingHeld = () => ({
	changedIn: [] as string[],
	thread: false,
	sidebar: false,
});

interface MailFreshnessContextValue {
	/** True once any of these accounts has grown since it was last acknowledged. */
	hasNewMail: (accountIds: readonly string[]) => boolean;
	/** Clears the flag for these accounts and re-baselines them from whatever
	 * is currently cached — called once a refresh has shown the user current
	 * data for them. */
	acknowledge: (accountIds: readonly string[]) => void;
	beginPress: SyncRoundTracker["beginPress"];
	noteRequested: SyncRoundTracker["noteRequested"];
}

const MailFreshnessContext = createContext<MailFreshnessContextValue | null>(
	null,
);

export const useMailFreshness = (): MailFreshnessContextValue => {
	const ctx = useContext(MailFreshnessContext);
	if (!ctx) {
		throw new Error(
			"useMailFreshness must be used inside <MailFreshnessProvider>",
		);
	}
	return ctx;
};

interface MailFreshnessProviderProps {
	accounts: RemitImapAccountResponse[];
	children: ReactNode;
}

/**
 * Watches every open account's sync status and flags which
 * accounts have grown since they were last shown to the user (#582 clause
 * 4). The flag is sticky until acknowledged: it lights the dot on whichever
 * `RefreshButton` reads this context and stays lit until a refresh clears it.
 *
 * A tick that sees a folder take a new highest UID also invalidates that
 * folder's thread listing and the open thread. It reorders nothing and asks the mail server for
 * nothing — the message is already on our side, so an open list showing it is a
 * cache read, not IMAP work. The dot is still the account-level signal.
 *
 * The sidebar is asked for again, once however many accounts changed, when new
 * mail arrived, or when an attempt at a round finished and its rows are behind the
 * status answer or a folder's mail changed since the answer before. The shell's
 * query client retries a refresh that fails.
 *
 * Those refreshes wait until no status answer is open, so accounts that are read
 * together share one. An answer that fails or is given up ends the wait as well,
 * and one that hangs holds the others back until their next poll at most.
 * After a Refresh press nothing waits, and leaving the mail view asks for what is
 * still held.
 *
 * A read or star change that the mail server refused after our server took it moves
 * the account's `lastChangeUndoneAt`. Only then are its lists, the open thread and
 * the sidebar asked for again. A server that never sends the time changes nothing.
 *
 * A new account's status is asked for every few seconds until its inbox was read,
 * because its first answers, such as one the account wizard left in the cache, can
 * come before its folders and its mail.
 *
 * The settings are asked for again when an account's list of folders changed. They
 * name its Trash and Archive among the folders known when they were read, which
 * for a new account is before all of them are found.
 */
export function MailFreshnessProvider({
	accounts,
	children,
}: MailFreshnessProviderProps) {
	const queryClient = useQueryClient();
	const { pushError, solved } = useErrorBanners();
	const { resultFolderIndex } = useMailContext();
	const accountsRef = useRef(accounts);
	accountsRef.current = accounts;
	const tracker = useMemo(() => {
		/** The accounts whose failure was told, until a round works again. */
		const told = new Set<string>();
		const { queryKey } = configOptions();
		// The status doesn't say that a sign-in has ended. The settings do.
		const needsSignIn = (accountId: string) =>
			queryClient
				.getQueryData(queryKey)
				?.accounts.find((account) => account.accountId === accountId)
				?.connectionState === "reauth_required";
		const onFailed = async (
			accountId: string,
			failures: number,
			error?: unknown,
		) => {
			if (told.has(accountId)) return;
			if (failures < KEEPS_FAILING && !needsSignIn(accountId)) return;
			told.add(accountId);
			// It can have ended since they were read. Not asked for any earlier, because
			// a failed read of the settings has a banner of its own.
			if (error === undefined)
				await queryClient.invalidateQueries({ queryKey });
			if (!told.has(accountId)) return;
			const email = accountsRef.current.find(
				(account) => account.accountId === accountId,
			)?.email;
			const title = email ? `Couldn't sync ${email}` : "Couldn't sync mail";
			pushError({
				...(needsSignIn(accountId)
					? {
							title,
							detail:
								"The sign-in ended. Open Settings › Accounts to sign in again.",
							isNoFault: true,
						}
					: buildMutationErrorBanner(title, SYNC_ROUND_ERROR, error)),
				unsolved: { wanted: "synced", ids: [accountId] },
			});
		};
		return new SyncRoundTracker(queryClient, onFailed, (accountId) => {
			told.delete(accountId);
			solved("synced", [accountId]);
		});
	}, [queryClient, pushError, solved]);
	useStaleAccountSync(accounts, tracker);

	const baselineRef = useRef(new Map<string, MailboxHighWaterMarks>());
	const seededRef = useRef(new Set<string>());
	// The previous tick's reading, distinct from the dot's baseline: the dot's
	// baseline is sticky until acknowledged, so comparing against it would
	// re-invalidate on every tick for as long as the dot stays lit.
	const previousMarksRef = useRef(new Map<string, MailboxHighWaterMarks>());
	const comparedRef = useRef(new Map<string, ComparedAnswer>());
	/** When the server last put a change of each account back, as last reported. */
	const undoneAtRef = useRef(new Map<string, number>());
	const [newMail, setNewMail] = useState<ReadonlySet<string>>(new Set());

	const { readings, reads } = useQueries({
		queries: accounts.map(({ accountId }) => ({
			...syncOperationsGetSyncStatusOptions({ path: { accountId } }),
			refetchInterval: statusPollMs,
			staleTime: FRESHNESS_POLL_MS,
		})),
		combine: (results) => ({
			readings: results.map(({ data }) => data),
			reads: results.map(({ isFetching, dataUpdatedAt, errorUpdatedAt }) => ({
				open: isFetching,
				endedAt: Math.max(dataUpdatedAt, errorUpdatedAt),
			})),
		}),
	});
	/** The status reads as they were before the wait, and whether the wait is over. */
	const waitRef = useRef({ before: reads, over: false });
	const heldRef = useRef(nothingHeld());
	const refreshHeld = useCallback(() => {
		const { changedIn, thread, sidebar } = heldRef.current;
		heldRef.current = nothingHeld();
		if (changedIn.length > 0)
			invalidateThreadListQueries(queryClient, threadListCacheKeys(changedIn));
		if (thread) void queryClient.invalidateQueries({ queryKey: OPEN_THREAD });
		if (sidebar) void invalidateSidebar(queryClient);
	}, [queryClient]);
	const accountIdsKey = accounts.map(({ accountId }) => accountId).join(",");

	// biome-ignore lint/correctness/useExhaustiveDependencies: readings and account IDs trigger observation; use the latest folder index and dot state when processing them.
	useEffect(() => {
		let changed = false;
		const held = heldRef.current;
		let foldersChanged = false;
		const sidebar = queryClient.getQueryData(sidebarOptions().queryKey);
		const next = new Set(newMail);
		accounts.forEach((account, index) => {
			const { accountId, syncedServices, lastSyncAt } = account;
			const data = readings[index];
			if (!data) return;
			tracker.observe(accountId, data);
			const current = highWaterMarksFrom(
				data.mailboxes ?? [],
				resultFolderIndex,
			);

			// Mail that has already landed on the server costs nothing more to
			// show, so a folder that took a UID above the last tick's reloads
			// its listing here. That caps how stale an open tab's list can get
			// at this poll's own interval, without a single extra IMAP round.
			const previous = previousMarksRef.current.get(accountId);
			const everyFolder = new Map(
				data.mailboxes?.map((mailbox) => [
					mailbox.mailboxId,
					mailbox.highWaterMarkUid,
				]),
			);
			previousMarksRef.current.set(accountId, everyFolder);
			// Not the sidebar's rows: other reloads can bring those up to date first.
			// Settings without `lastSyncAt` were read before the first look for folders
			// was done, so they can miss some that this first answer has.
			if (
				previous
					? previous.size !== everyFolder.size ||
						[...everyFolder.keys()].some((id) => !previous.has(id))
					: everyFolder.size > 0 && lastSyncAt === undefined
			)
				foldersChanged = true;
			const grown = previous ? grownMailboxIds(previous, everyFolder) : [];
			const arrivals = grown.filter((mailboxId) => current.has(mailboxId));
			// A reply in the thread on screen can land in any folder, Sent included.
			if (grown.length > 0) held.thread = true;
			if (arrivals.length > 0) {
				held.changedIn.push(...arrivals);
				// The rows can hold new mail that the count, read a moment earlier, missed.
				held.sidebar = true;
			}

			const { lastChangeUndoneAt } = data;
			if (lastChangeUndoneAt !== undefined) {
				const changeUndone =
					previous && lastChangeUndoneAt !== undoneAtRef.current.get(accountId);
				undoneAtRef.current.set(accountId, lastChangeUndoneAt);
				// It does not say which mail, so it can be in any folder of the account.
				if (changeUndone) {
					held.changedIn.push(...everyFolder.keys());
					held.thread = true;
					held.sidebar = true;
				}
			}

			// Without rows the load on its way brings what this answer says.
			const mail: FolderMail = new Map(
				data.mailboxes?.map((mailbox) => [mailbox.mailboxId, mailbox]),
			);
			const compared: ComparedAnswer = (sidebar &&
				comparedRef.current.get(accountId)) || {
				finished: mail,
				completed: mail,
			};
			comparedRef.current.set(accountId, compared);
			const completed = data.syncPhase === "complete";
			const attemptEnded =
				(completed || data.syncPhase === "error") && data !== compared.answer;
			// The sidebar leaves out an account whose Mail is off; the answer does not.
			if (
				sidebar &&
				syncedServices.includes("Mail") &&
				(attemptEnded || arrivals.length > 0)
			) {
				if (
					foldersDiffer(
						sidebar.folders.filter((folder) => folder.accountId === accountId),
						data,
					) ||
					(attemptEnded &&
						(mailDiffers(compared.finished, mail) ||
							(completed && mailDiffers(compared.completed, mail))))
				)
					held.sidebar = true;
				if (attemptEnded) {
					comparedRef.current.set(accountId, {
						answer: data,
						finished: mail,
						completed: completed ? mail : compared.completed,
					});
				} else {
					// While the round runs, a folder that took mail can have more to come.
					for (const mailbox of data.mailboxes) {
						if (
							mailbox.phase !== "complete" ||
							!arrivals.includes(mailbox.mailboxId)
						)
							continue;
						compared.finished.set(mailbox.mailboxId, mailbox);
						compared.completed.set(mailbox.mailboxId, mailbox);
					}
				}
			}

			if (!seededRef.current.has(accountId)) {
				seededRef.current.add(accountId);
				baselineRef.current.set(accountId, current);
				return;
			}
			if (next.has(accountId)) return;
			const baseline = baselineRef.current.get(accountId) ?? new Map();
			if (hasGrown(baseline, current)) {
				next.add(accountId);
				changed = true;
			}
		});
		if (foldersChanged)
			void queryClient.invalidateQueries({
				queryKey: configOptions().queryKey,
			});
		if (changed) setNewMail(next);
	}, [accountIdsKey, readings, tracker]);

	useEffect(() => {
		const wait = waitRef.current;
		// An account that answered or failed during the wait and is asked again has
		// started its next poll. One asked for the first time only joins the wait.
		wait.over ||= reads.some(
			({ open, endedAt }, index) =>
				open && endedAt !== wait.before[index]?.endedAt,
		);
		const answering = reads.some(({ open }) => open);
		if (!answering || wait.over || isHotSyncWindowActive()) refreshHeld();
		if (!answering) waitRef.current = { before: reads, over: false };
	}, [reads, refreshHeld]);
	useEffect(() => {
		const unsubscribe = subscribeHotSyncWindow(refreshHeld);
		return () => {
			unsubscribe();
			refreshHeld();
		};
	}, [refreshHeld]);

	const hasNewMail = useCallback(
		(ids: readonly string[]) => ids.some((id) => newMail.has(id)),
		[newMail],
	);

	const acknowledge = useCallback(
		(ids: readonly string[]) => {
			setNewMail((prev) => {
				if (ids.every((id) => !prev.has(id))) return prev;
				const next = new Set(prev);
				for (const id of ids) next.delete(id);
				return next;
			});
			for (const accountId of ids) {
				// The round tracker and freshness observer share this status reading.
				const data = queryClient.getQueryData(
					syncOperationsGetSyncStatusOptions({ path: { accountId } }).queryKey,
				) as
					| { mailboxes?: readonly RemitImapMailboxSyncProgress[] }
					| undefined;
				baselineRef.current.set(
					accountId,
					highWaterMarksFrom(data?.mailboxes ?? [], resultFolderIndex),
				);
				seededRef.current.add(accountId);
			}
		},
		[queryClient, resultFolderIndex],
	);

	const roundControls = useMemo(
		() => ({
			beginPress: tracker.beginPress.bind(tracker),
			noteRequested: tracker.noteRequested.bind(tracker),
		}),
		[tracker],
	);
	const value = useMemo(
		() => ({ hasNewMail, acknowledge, ...roundControls }),
		[hasNewMail, acknowledge, roundControls],
	);

	return (
		<MailFreshnessContext.Provider value={value}>
			{children}
		</MailFreshnessContext.Provider>
	);
}
