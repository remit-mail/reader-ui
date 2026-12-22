import {
	syncOperationsGetSyncStatusOptions,
	threadDetailOperationsListThreadMessagesQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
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
import { useStaleAccountSync } from "../hooks/useStaleAccountSync";
import { isHotSyncWindowActive } from "./hot-sync-window";
import { useMailContext } from "./mail-context";
import type { ResultFolderIndex } from "./result-folder";
import { invalidateSidebar, sidebarOptions } from "./sidebar";
import { SYNC_ROUND_ERROR, SyncRoundTracker } from "./sync-round-tracker";
import {
	invalidateThreadListQueries,
	threadListCacheKeys,
} from "./thread-list-cache";

/**
 * How often the background poll re-reads each open account's sync status.
 * `getSyncStatus` is a DDB read with no IMAP call and no queue write (see
 * typespec Sync Operations), so this is the cheap side of the refresh
 * feature — the once-a-minute check that decides whether anything is worth
 * surfacing, never a refetch of the mailbox or brief content itself.
 */
export const FRESHNESS_POLL_MS = 60_000;
const REFRESH_POLL_MS = 2000;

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

/** Each folder's counts in one status answer, as a value to compare. */
type FolderCounts = Map<string, string>;

/**
 * Compared with an earlier answer and never with a sidebar row, because a row
 * already includes the moves and read marks the mail server has yet to take.
 *
 * An older server sends no `unseenCount`, and there a moved `lastSyncedAt` stands
 * in for it. It says nothing on a newer one, where every round moves it.
 */
const folderCounts = (
	mailboxes: readonly (RemitImapMailboxSyncProgress & {
		// Goes once the pinned client declares it.
		unseenCount?: number;
	})[],
): FolderCounts =>
	new Map(
		mailboxes.map(({ mailboxId, messagesTotal, unseenCount, lastSyncedAt }) => [
			mailboxId,
			[messagesTotal, unseenCount ?? `synced ${lastSyncedAt}`].join(),
		]),
	);

const countsDiffer = (before: FolderCounts, after: FolderCounts): boolean =>
	[...after].some(([mailboxId, counts]) => before.get(mailboxId) !== counts);

/** What an account's next finished attempt is compared with. */
interface ComparedAttempt {
	/** The last one compared. A retry keeps its round's stamp, so the phase counts too. */
	attempt?: string;
	finished: FolderCounts;
	/**
	 * The counts of the last completed round. A failed attempt can save a folder's
	 * counts before its mail, and the labels on that mail only count once the round
	 * completes.
	 */
	completed: FolderCounts;
	/** How often the sidebar had loaded when it was last asked for. */
	askedAt?: number;
}

/** Matches the open thread's messages, whichever thread that is. */
const openThreadPrefix = () => [
	{
		_id: threadDetailOperationsListThreadMessagesQueryKey({
			path: { threadId: "" },
		})[0]._id,
	},
];

/** Whether any mailbox took a new message at all — the dot's own question. */
export const hasGrown = (
	baseline: MailboxHighWaterMarks,
	current: MailboxHighWaterMarks,
): boolean => grownMailboxIds(baseline, current).length > 0;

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
 * The sidebar is asked for again, once however many accounts changed, when a
 * folder took new mail or an attempt at a round finished, and its rows are behind
 * the status answer or a count moved since the answer before. A refresh that
 * failed is asked for again after the next finished attempt.
 */
export function MailFreshnessProvider({
	accounts,
	children,
}: MailFreshnessProviderProps) {
	const queryClient = useQueryClient();
	const { pushError } = useErrorBanners();
	const { resultFolderIndex } = useMailContext();
	const accountsRef = useRef(accounts);
	accountsRef.current = accounts;
	const tracker = useMemo(
		() =>
			new SyncRoundTracker(queryClient, (accountId) => {
				const email = accountsRef.current.find(
					(account) => account.accountId === accountId,
				)?.email;
				pushError(
					buildMutationErrorBanner(
						email ? `Couldn't sync ${email}` : "Couldn't sync mail",
						SYNC_ROUND_ERROR,
						undefined,
					),
				);
			}),
		[queryClient, pushError],
	);
	useStaleAccountSync(accounts, tracker);

	const baselineRef = useRef(new Map<string, MailboxHighWaterMarks>());
	const seededRef = useRef(new Set<string>());
	// The previous tick's reading, distinct from the dot's baseline: the dot's
	// baseline is sticky until acknowledged, so comparing against it would
	// re-invalidate on every tick for as long as the dot stays lit.
	const previousMarksRef = useRef(new Map<string, MailboxHighWaterMarks>());
	const comparedRef = useRef(new Map<string, ComparedAttempt>());
	const [newMail, setNewMail] = useState<ReadonlySet<string>>(new Set());

	const readings = useQueries({
		queries: accounts.map(({ accountId }) => ({
			...syncOperationsGetSyncStatusOptions({ path: { accountId } }),
			refetchInterval: () =>
				isHotSyncWindowActive() ? REFRESH_POLL_MS : FRESHNESS_POLL_MS,
			staleTime: FRESHNESS_POLL_MS,
		})),
		combine: (results) => results.map(({ data }) => data),
	});
	const accountIdsKey = accounts.map(({ accountId }) => accountId).join(",");

	// biome-ignore lint/correctness/useExhaustiveDependencies: readings and account IDs trigger observation; use the latest folder index and dot state when processing them.
	useEffect(() => {
		let changed = false;
		let anyFolderGrew = false;
		let sidebarChanged = false;
		const { data: sidebar, dataUpdateCount: sidebarLoads } =
			queryClient.getQueryState(sidebarOptions().queryKey) ?? {};
		const next = new Set(newMail);
		accounts.forEach(({ accountId, syncedServices }, index) => {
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
			const grown = previous ? grownMailboxIds(previous, everyFolder) : [];
			const arrivals = grown.filter((mailboxId) => current.has(mailboxId));
			if (grown.length > 0) anyFolderGrew = true;
			if (arrivals.length > 0) {
				invalidateThreadListQueries(queryClient, threadListCacheKeys(arrivals));
			}

			// Without rows the load on its way brings what this answer says.
			const counts = folderCounts(data.mailboxes ?? []);
			const compared: ComparedAttempt = (sidebar &&
				comparedRef.current.get(accountId)) || {
				finished: counts,
				completed: counts,
			};
			comparedRef.current.set(accountId, compared);
			const attempt = `${data.syncRequestedAt} ${data.syncPhase}`;
			const completed = data.syncPhase === "complete";
			const attemptEnded =
				(completed || data.syncPhase === "error") &&
				attempt !== compared.attempt;
			// The sidebar leaves out an account whose Mail is off; the answer does not.
			if (
				sidebar &&
				syncedServices.includes("Mail") &&
				(attemptEnded || arrivals.length > 0)
			) {
				let behind = foldersDiffer(
					sidebar.folders.filter((folder) => folder.accountId === accountId),
					data,
				);
				if (attemptEnded) {
					behind ||=
						compared.askedAt === sidebarLoads ||
						countsDiffer(compared.finished, counts) ||
						(completed && countsDiffer(compared.completed, counts));
					comparedRef.current.set(accountId, {
						attempt,
						finished: counts,
						completed: completed ? counts : compared.completed,
						askedAt: behind ? sidebarLoads : undefined,
					});
				} else {
					// The round is still running: only the folders that took mail are done.
					for (const [mailboxId, count] of counts) {
						if (!arrivals.includes(mailboxId)) continue;
						compared.finished.set(mailboxId, count);
						compared.completed.set(mailboxId, count);
					}
				}
				if (behind) sidebarChanged = true;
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
		// A reply in the thread on screen can land in any folder, Sent included.
		if (anyFolderGrew)
			void queryClient.invalidateQueries({ queryKey: openThreadPrefix() });
		if (sidebarChanged) void invalidateSidebar(queryClient);
		if (changed) setNewMail(next);
	}, [accountIdsKey, readings, tracker]);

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
