/**
 * Senders & Rules — 2-pane page: rule groups left, dense filterable
 * sender table right. Built to scale to hundreds of flagged senders.
 *
 * VIP, Blocked and Never in Spam list their whole group from
 * GET /addresses/search with the `flag` filter. Muted has no server-side
 * filter, so its senders are found by searching and filtered on the flag here.
 */
import {
	addressDetailOperationsUpdateAddressMutation,
	addressOperationsSearchAddressesOptions,
	meOperationsListVipSuggestionsOptions,
	meOperationsListVipSuggestionsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type {
	RemitImapAddressResponse,
	RemitImapVipSuggestionEntry,
} from "@remit/api-http-client/types.gen.ts";
import {
	Button,
	FailureAlert,
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	Kbd,
	SenderFlagRow,
	SenderGroupSwitch,
	Skeleton,
} from "@remit/ui";
import { Search, Star, X } from "@remit/ui/icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { z } from "zod";
import { SettingsOffline } from "../../components/settings/SettingsOffline";
import { SettingsPage } from "../../components/settings/SettingsPage";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useNoConnection } from "../../hooks/useNoConnection";
import { formatDate } from "../../lib/format";
import { sendersHelp } from "./-shared/help-copy";

const SENDER_GROUPS = ["vip", "muted", "blocked", "neverSpam"] as const;

const sendersSearchSchema = z.object({
	group: z.enum(SENDER_GROUPS).optional(),
});

export const Route = createFileRoute("/settings/senders")({
	component: SendersSettings,
	validateSearch: sendersSearchSchema,
});

/* ------------------------------------------------------------------ */
/* Types                                                              */
/* ------------------------------------------------------------------ */

type SenderGroup = (typeof SENDER_GROUPS)[number];

const groupLabels: Record<SenderGroup, string> = {
	vip: "VIPs",
	muted: "Muted",
	blocked: "Blocked (reported)",
	neverSpam: "Never in Spam",
};

const FLAGGED_GROUP_LIMIT = 500;

const groupNouns: Record<SenderGroup, string> = {
	vip: "VIP",
	muted: "muted",
	blocked: "blocked",
	neverSpam: "never-in-spam",
};

const flagOf = (address: RemitImapAddressResponse, group: SenderGroup) =>
	address.flags?.[group];

/* ------------------------------------------------------------------ */
/* VIP group: served from suggestions endpoint                        */
/* ------------------------------------------------------------------ */

/** Each row sends its own request, so what became of it stays at that row. */
function VipSuggestionRow({
	suggestion: s,
}: {
	suggestion: RemitImapVipSuggestionEntry;
}) {
	const queryClient = useQueryClient();
	const name = s.displayName ?? s.normalizedEmail;
	const refusal = useRef<HTMLDivElement>(null);

	const addMutation = useMutation({
		...addressDetailOperationsUpdateAddressMutation(),
		onSettled: () => {
			queryClient.invalidateQueries({
				queryKey: meOperationsListVipSuggestionsQueryKey(),
			});
			queryClient.invalidateQueries({
				queryKey: [{ _id: "addressOperationsSearchAddresses" }],
			});
		},
	});

	useEffect(() => {
		if (addMutation.isError)
			refusal.current?.scrollIntoView({ block: "nearest" });
	}, [addMutation.isError]);

	return (
		<div>
			<SenderFlagRow
				name={name}
				email={s.normalizedEmail}
				meta={
					s.replyCount > 0
						? `${s.inboundCount} received · you replied ${s.replyCount}×`
						: `${s.inboundCount} received · you've never replied`
				}
				trailing={
					<Button
						variant="ghost"
						size="sm"
						className="min-h-11 desktop:min-h-7"
						aria-busy={addMutation.isPending}
						onClick={() => {
							if (addMutation.isPending) return;
							addMutation.mutate({
								path: { addressId: s.addressId },
								body: {
									flags: {
										vip: { value: true, setAt: Date.now(), setBy: "user" },
									},
								},
							});
						}}
					>
						<Star />
						Add VIP
					</Button>
				}
			/>
			{addMutation.isError && (
				<div className="px-3 pb-3">
					<FailureAlert
						ref={refusal}
						className="scroll-my-4"
						title={`Couldn't add ${name} as a VIP`}
						error={addMutation.error}
					/>
				</div>
			)}
		</div>
	);
}

export function VipGroupPane({ query }: { query: string }) {
	const suggestionsQuery = useQuery(meOperationsListVipSuggestionsOptions());
	const { data, isPending, isLoadingError, error } = suggestionsQuery;
	const isOffline = useNoConnection(suggestionsQuery);
	const suggestions = data?.suggestions ?? [];
	const q = query.trim().toLowerCase();
	const filtered = q
		? suggestions.filter(
				(s) =>
					(s.displayName ?? "").toLowerCase().includes(q) ||
					s.normalizedEmail.toLowerCase().includes(q),
			)
		: suggestions;

	if (isOffline) return <SettingsOffline />;

	if (isPending) {
		return (
			<div
				className="grid gap-2 px-3 py-3"
				role="status"
				aria-label="Loading VIP suggestions"
			>
				<Skeleton className="h-4 w-1/3" />
				<Skeleton className="h-4 w-1/2" />
			</div>
		);
	}

	if (isLoadingError) {
		return (
			<div className="px-3 py-3">
				<FailureAlert title="Couldn't load VIP suggestions" error={error} />
			</div>
		);
	}

	if (suggestions.length === 0) {
		return (
			<div className="px-3 py-5 text-dense text-faint">
				No VIP suggestions yet. As you reply to senders, they&apos;ll appear
				here. Press <Kbd>v</Kbd> on any message to promote a sender to VIP.
			</div>
		);
	}

	if (filtered.length === 0) {
		return (
			<p className="px-3 py-5 text-dense text-faint">
				No VIPs match &ldquo;{query}&rdquo;.
			</p>
		);
	}

	return (
		<>
			<div className="px-3 py-1 text-xs font-semibold uppercase tracking-wider text-faint">
				Suggested — promote to VIP
			</div>
			{filtered.map((suggestion) => (
				<VipSuggestionRow key={suggestion.addressId} suggestion={suggestion} />
			))}
		</>
	);
}

/* ------------------------------------------------------------------ */
/* Flag groups: listed through the address search                    */
/* ------------------------------------------------------------------ */

export function SearchGroupPane({
	group,
	query,
	onCount,
	saysOffline = true,
}: {
	group: SenderGroup;
	query: string;
	/** `null` while nobody knows how many there are. */
	onCount?: (count: number | null) => void;
	/** Off when the suggestions below already say that there is no connection. */
	saysOffline?: boolean;
}) {
	const debouncedQ = useDebouncedValue(query.trim(), 300);
	const queryClient = useQueryClient();
	const [retryId, setRetryId] = useState<string | null>(null);

	const trustFlag = group === "muted" ? undefined : group;
	const enabled = trustFlag !== undefined || debouncedQ.length >= 2;

	const searchOptions = addressOperationsSearchAddressesOptions({
		query: {
			q: debouncedQ,
			limit: trustFlag ? FLAGGED_GROUP_LIMIT : 50,
			flag: trustFlag,
		},
	});

	const searchQuery = useQuery({ ...searchOptions, enabled });
	const { data, isPending, isLoadingError, error } = searchQuery;
	const isOffline = useNoConnection(searchQuery);

	const removeMutation = useMutation({
		...addressDetailOperationsUpdateAddressMutation(),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: searchOptions.queryKey });
		},
	});

	const items = trustFlag
		? (data?.items ?? [])
		: (data?.items ?? []).filter(
				(a: RemitImapAddressResponse) => flagOf(a, group)?.value ?? false,
			);

	const count = data ? items.length : null;
	useEffect(() => {
		onCount?.(count);
	}, [onCount, count]);

	if (!enabled) {
		return (
			<div className="px-3 py-5 text-dense text-faint space-y-2">
				<p>
					Type 2+ characters to search {groupNouns[group]} senders by name or
					address.
				</p>
				<p className="text-xs text-faint">
					Press <Kbd>m</Kbd> on any message to mute its sender; <Kbd>b</Kbd> to
					block.
				</p>
			</div>
		);
	}

	if (isOffline) return saysOffline ? <SettingsOffline /> : null;

	if (isPending) {
		return (
			<div
				className="grid gap-2 px-3 py-3"
				role="status"
				aria-label="Searching"
			>
				<Skeleton className="h-4 w-1/3" />
				<Skeleton className="h-4 w-1/2" />
			</div>
		);
	}

	if (isLoadingError) {
		return (
			<div className="px-3 py-3">
				<FailureAlert title="Search failed" error={error} />
			</div>
		);
	}

	if (items.length === 0) {
		return (
			<p className="px-3 py-5 text-dense text-faint">
				{debouncedQ
					? `No ${groupNouns[group]} senders matching \u201c${debouncedQ}\u201d.`
					: `No ${groupNouns[group]} senders yet.`}
			</p>
		);
	}

	return (
		<>
			{items.map((a: RemitImapAddressResponse) => {
				const flag = flagOf(a, group);
				// The search response carries no engagement counts, so the row's
				// info line is the flag provenance (when/why it was flagged)
				// rather than echoing the email already in the header.
				const meta = flag
					? [
							groupNouns[group],
							flag.setAt
								? formatDate(flag.setAt, {
										month: "short",
										year: "numeric",
									}) || null
								: null,
							flag.reason ? `— ${flag.reason}` : null,
						]
							.filter(Boolean)
							.join(" ")
					: groupNouns[group];

				const isPendingRemove =
					removeMutation.isPending &&
					removeMutation.variables?.path.addressId === a.addressId;
				const isFailedRemove =
					removeMutation.isError && retryId === a.addressId;

				return (
					<SenderFlagRow
						key={a.addressId}
						name={a.displayName ?? a.normalizedEmail}
						email={a.normalizedEmail}
						danger={group === "blocked"}
						meta={meta}
						trailing={
							isFailedRemove ? (
								<Button
									variant="secondary"
									size="sm"
									onClick={() => {
										setRetryId(a.addressId);
										removeMutation.mutate({
											path: { addressId: a.addressId },
											body: {
												flags: { [group]: { value: false, setAt: Date.now() } },
											},
										});
									}}
								>
									Retry
								</Button>
							) : (
								<Button
									variant="ghost"
									size="icon-sm"
									aria-busy={isPendingRemove}
									aria-label={`Remove ${groupNouns[group]} flag`}
									onClick={() => {
										if (isPendingRemove) return;
										setRetryId(a.addressId);
										removeMutation.mutate({
											path: { addressId: a.addressId },
											body: {
												flags: { [group]: { value: false, setAt: Date.now() } },
											},
										});
									}}
								>
									<X />
								</Button>
							)
						}
					/>
				);
			})}
		</>
	);
}

/* ------------------------------------------------------------------ */
/* Page component                                                     */
/* ------------------------------------------------------------------ */

function SendersSettings() {
	const navigate = useNavigate();
	const group = Route.useSearch({ select: (search) => search.group ?? "vip" });
	const setGroup = (next: SenderGroup) =>
		void navigate({
			to: "/settings/senders",
			search: { group: next },
			replace: true,
		});
	const [query, setQuery] = useState("");

	const isSuggestionsOffline = useNoConnection(
		useQuery({
			...meOperationsListVipSuggestionsOptions(),
			enabled: group === "vip",
		}),
	);

	const [matched, setMatched] = useState<number | null>(null);
	const [groupCounts, setGroupCounts] = useState<
		Record<SenderGroup, number | null>
	>({ vip: null, muted: null, blocked: null, neverSpam: null });

	const handleSearchCount = useCallback(
		(count: number | null) => {
			setMatched(count);
			setGroupCounts((prev) => ({ ...prev, [group]: count }));
		},
		[group],
	);

	const total = groupCounts[group];

	return (
		<SettingsPage
			activeId="senders"
			title="Senders & Rules"
			description="Per-sender preferences — set with one key from any message, managed here."
			help={sendersHelp}
		>
			<SenderGroupSwitch<SenderGroup>
				active={group}
				onSelect={(g) => {
					setGroup(g);
					setQuery("");
				}}
				options={SENDER_GROUPS.map((g) => ({
					id: g,
					label: groupLabels[g],
					count: groupCounts[g],
				}))}
			/>

			<InputGroup>
				<InputGroupAddon>
					<Search />
				</InputGroupAddon>
				<InputGroupInput
					placeholder={`Filter ${groupLabels[group].toLowerCase()} by name or address`}
					value={query}
					onChange={(e) => setQuery(e.target.value)}
				/>
			</InputGroup>

			<div className="divide-y divide-border overflow-hidden rounded-lg bg-card shadow-soft">
				<SearchGroupPane
					group={group}
					query={query}
					onCount={handleSearchCount}
					saysOffline={group !== "vip" || !isSuggestionsOffline}
				/>
				{group === "vip" && <VipGroupPane query={query} />}
			</div>

			<footer className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted-foreground">
				<span>
					{total !== null && `${matched} of ${total} flagged senders`}
				</span>
				<span>
					<Kbd>j</Kbd> <Kbd>k</Kbd> navigate · <Kbd>⌫</Kbd> remove flag
				</span>
			</footer>
		</SettingsPage>
	);
}
