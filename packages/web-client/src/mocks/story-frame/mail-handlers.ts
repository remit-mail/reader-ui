import type {
	AccountDetailOperationsUpdateAccountResponse,
	AddressDetailOperationsUpdateAddressResponse,
	AddressOperationsSearchAddressesResponse,
	CalendarEventDetailOperationsGetCalendarEventResponse,
	CalendarEventOperationsListCalendarEventsResponse,
	CalendarFreeBusyOperationsListCalendarFreeBusyResponse,
	CalendarOperationsListCalendarsResponse,
	CalendarSuggestionOperationsListCalendarSuggestionsResponse,
	CalendarTaskDetailOperationsGetCalendarTaskResponse,
	CalendarTaskOperationsListCalendarTasksResponse,
	FilterOperationsListFiltersResponse,
	LabelOperationsListLabelsResponse,
	MailboxDetailOperationsRenameMailboxResponse,
	MeOperationsListQuarantineResponse,
	MeOperationsListVipSuggestionsResponse,
	MessageBulkOperationsDeleteMessagesData,
	MessageBulkOperationsDeleteMessagesResponse,
	MessageBulkOperationsMoveMessagesData,
	MessageBulkOperationsMoveMessagesResponse,
	MessageBulkOperationsUpdateFlagsResponse,
	MessageBulkOperationsUpdateMessageLabelsData,
	MessageBulkOperationsUpdateMessageLabelsResponse,
	MessageCalendarSuggestionOperationsListMessageCalendarSuggestionsResponse,
	MessageOperationsUpdateMessageFlagsData,
	MessageOperationsUpdateMessageFlagsResponse,
	OAuthOperationsOauthStartResponse,
	OrganizeOperationsPreviewOrganizeResponse,
	OutboxOperationsListOutboxMessagesResponse,
	PeopleOperationsListPeopleErrors,
	RemitImapAccountResponse,
	RemitImapCalendarEventInstance,
	RemitImapCalendarResponse,
	RemitImapConfigDescriptionResponse,
	RemitImapCopyOutboxAttachmentInput,
	RemitImapCreateCalendarInput,
	RemitImapCreateOutboxMessageInput,
	RemitImapDescribeMessageResponse,
	RemitImapOpenCalendarChangeList,
	RemitImapOutboxAttachmentResponse,
	RemitImapOutboxMessageResponse,
	RemitImapRefreshCalendarsResponse,
	RemitImapRescanInput,
	RemitImapRescanResult,
	RemitImapSpamReportBulkResult,
	RemitImapThreadMessageResponse,
	RemitImapThreadSearchResponse,
	RemitImapUpdateOutboxMessageInput,
	RemitImapUpdateUserSettingsInput,
	SidebarOperationsListSidebarResponse,
	SyncOperationsGetSyncStatusResponse,
	SyncOperationsTriggerSyncResponse,
	SystemOperationsGetSystemUpdateResponse,
	ThreadDetailOperationsListThreadMessagesResponse,
	ThreadOperationsListThreadsResponse,
	TrashOperationsEmptyTrashResponse,
	TrashOperationsGetTrashResponse,
} from "@remit/api-http-client/types.gen.ts";
import { delay, type HttpHandler, HttpResponse, http } from "msw";
import { copiedAttachmentId } from "../../lib/copied-attachment-id";
import { makeConfig, makeSidebar } from "../../test-support/fixtures";
import { subscribedCalendar } from "./calendar-story-fixtures";
import { instancesWithin } from "./calendar-window";
import type { MailWorld } from "./mail-world";

const API = "/api";
/** The server gives a conversation this many mails at a time. */
const CONVERSATION_PAGE = 100;
const MAX_MESSAGE_BYTES = 25 * 1024 * 1024;

export interface MailHandlerOptions {
	withholdCounts?: boolean;
	pageSize?: number;
	holdLaterPages?: boolean;
	draftSave?: "saves" | "refused";
	/** Another device deletes a draft right after it was opened. */
	deletedElsewhere?: boolean;
	draftDiscard?: "discards" | "refused";
	/** What another device makes of a draft, right after it is opened here. */
	changedElsewhere?: string;
	send?: "sends" | "holds" | "unanswered";
	/** Adding a file of the original to a forward. */
	forwardFile?: "adds" | "holds" | "unanswered" | "draftIsGone";
	search?: "answers" | "holds";
	config?: "answers" | "holds";
	/** The calendar reads: answered, lost on the network, or never answered. */
	calendarEvents?: "answers" | "fails" | "holds";
	calendars?: "answers" | "fails" | "holds";
	/** Adding a calendar: read, or refused for one of three reasons, or never answered. */
	subscribe?: "reads" | "refused" | "tooLarge" | "invalid" | "holds";
	/** Why the address is refused. Left out for an older server, which gives no reason. */
	refusedFor?: { reason: string; httpStatus?: string };
	/** How long the address of a calendar takes to read, in milliseconds. */
	subscribeTakes?: number;
	/** What reading the subscribed calendars again finds: the same, or `feedEvents`. */
	refresh?: "same" | "changed";
	/** Deleted and moved mail stays gone from its folder. */
	remembersMoves?: boolean;
}

const contentPath = (row: RemitImapThreadMessageResponse): string =>
	`/content/accounts/${row.accountConfigId}/${row.accountId}/messages/${row.messageId}/parts/1`;

const attachmentOnly = (row: RemitImapThreadMessageResponse): boolean =>
	row.hasAttachment && !row.snippet;

const bodyPartsOf = (
	row: RemitImapThreadMessageResponse,
	body: string | undefined,
): RemitImapDescribeMessageResponse["bodyParts"] =>
	attachmentOnly(row)
		? [
				{
					bodyPartId: `part-${row.messageId}`,
					partPath: "1",
					mediaType: "APPLICATION",
					mediaSubtype: "pdf",
					sizeOctets: 48_000,
					isMultipart: false,
					disposition: "attachment",
					isAttachment: true,
					dispositionFilename: "scan.pdf",
					contentUrl: contentPath(row),
				},
			]
		: [
				{
					bodyPartId: `part-${row.messageId}`,
					partPath: "1",
					mediaType: "TEXT",
					mediaSubtype: body?.startsWith("<") ? "html" : "plain",
					sizeOctets: (row.snippet ?? "").length,
					isMultipart: false,
					isAttachment: false,
					contentUrl: contentPath(row),
				},
			];

const describe = (
	row: RemitImapThreadMessageResponse,
	account: RemitImapAccountResponse | undefined,
	body: string | undefined,
	files: RemitImapDescribeMessageResponse["bodyParts"] = [],
): RemitImapDescribeMessageResponse => ({
	message: {
		messageId: row.messageId,
		mailboxId: row.mailboxId,
		uid: 1,
		rfc822Size: 2048,
		internalDate: row.sentDate,
		status: row.status,
		abandonedMutation: row.abandonedMutation,
		spamVerdict: row.spamVerdict,
		spamCleared: row.spamCleared,
	},
	envelope: {
		messageId: row.messageId,
		date: row.sentDate,
		subject: row.subject,
		from: [
			{
				addressId: `addr-${row.messageId}`,
				displayName: row.fromName,
				normalizedEmail: row.fromEmail ?? "",
				addressRole: "from",
				addressOrder: 0,
			},
		],
		to: account
			? [
					{
						addressId: `addr-${account.accountId}`,
						normalizedEmail: account.email,
						addressRole: "to",
						addressOrder: 0,
					},
				]
			: [],
		cc: [],
		bcc: [],
		replyTo: [],
		category: row.category,
		senderTrust: row.senderTrust,
	},
	flags: row.isRead ? ["\\Seen"] : [],
	bodyParts: [...bodyPartsOf(row, body), ...files],
	references: [],
});

const matchesText = (
	row: RemitImapThreadMessageResponse,
	needle: string,
	fields: (keyof RemitImapThreadMessageResponse)[],
): boolean => {
	const lowered = needle.toLowerCase();
	return fields.some((field) =>
		String(row[field] ?? "")
			.toLowerCase()
			.includes(lowered),
	);
};

const narrow = (
	rows: RemitImapThreadMessageResponse[],
	params: URLSearchParams,
): RemitImapThreadMessageResponse[] => {
	const categories = params.getAll("category");
	const query = params.get("query");
	const from = params.get("from");
	const subject = params.get("subject");
	const accountId = params.get("accountId");
	const mailboxId = params.get("mailboxId");
	return rows.filter((row) => {
		if (params.get("starred") === "true" && !row.hasStars) return false;
		if (params.get("muted") === "false" && row.muted) return false;
		if (params.get("unread") === "true" && row.isRead) return false;
		if (params.get("attachments") === "true" && !row.hasAttachment)
			return false;
		if (categories.length > 0 && !categories.includes(row.category))
			return false;
		if (accountId && row.accountId !== accountId) return false;
		if (mailboxId && row.mailboxId !== mailboxId) return false;
		if (query && !matchesText(row, query, ["subject", "fromName", "snippet"]))
			return false;
		if (from && !matchesText(row, from, ["fromName", "fromEmail"]))
			return false;
		if (subject && !matchesText(row, subject, ["subject"])) return false;
		return true;
	});
};

const newestFirst = (
	rows: RemitImapThreadMessageResponse[],
): RemitImapThreadMessageResponse[] =>
	[...rows].sort((a, b) => b.sentDate - a.sentDate);

const listing = (
	rows: RemitImapThreadMessageResponse[],
	params: URLSearchParams,
	options: MailHandlerOptions,
): RemitImapThreadSearchResponse => {
	const offset = Number(params.get("continuationToken") ?? 0);
	const size = options.pageSize ?? Number(params.get("limit") ?? rows.length);
	const next = offset + size;
	const counted = params.get("count") === "true" && !options.withholdCounts;
	return {
		items:
			params.get("results") === "false"
				? []
				: newestFirst(rows).slice(offset, next),
		continuationToken:
			options.pageSize !== undefined && next < rows.length
				? String(next)
				: undefined,
		count: counted ? new Set(rows.map((row) => row.threadId)).size : undefined,
	};
};

const pending = (): Promise<never> => new Promise<never>(() => undefined);

export const mailHandlers = (
	seed: MailWorld,
	options: MailHandlerOptions = {},
): HttpHandler[] => {
	const world = {
		...seed,
		threads: seed.threads.map((row) => ({ ...row })),
		mailboxes: seed.mailboxes.map((mailbox) => ({ ...mailbox })),
	};
	const addedCalendars: RemitImapCalendarResponse[] = [];
	const addedEvents: RemitImapCalendarEventInstance[] = [];
	let feedsReadAt = 0;
	let feedsChanged = false;
	const readFeeds = (requestedAt: number) => {
		feedsReadAt = requestedAt;
		if (options.refresh !== "changed" || feedsChanged) return;
		feedsChanged = true;
		for (const { calendarId, source } of world.calendars) {
			if (source !== "Subscribed") continue;
			addedEvents.push(
				...world.feedEvents.map((event) => ({ ...event, calendarId })),
			);
		}
	};
	const byMessageId = new Map(world.threads.map((row) => [row.messageId, row]));
	const inboxIds = new Set(
		world.accounts.flatMap((account) =>
			account.folderAppointments
				.filter((appointment) => appointment.role === "Inbox")
				.map((appointment) => appointment.mailboxId),
		),
	);

	// The server goes by the mail server's own mark, not by the appointment, and
	// outside Starred by the path of Gmail's Trash as well.
	const leftOutIds = (starred: boolean) =>
		new Set(
			world.mailboxes
				.filter(
					({ specialUse, fullPath }) =>
						specialUse?.includes("Trash") ||
						(!starred && fullPath.toLowerCase() === "[gmail]/trash"),
				)
				.map((mailbox) => mailbox.mailboxId),
		);

	const mutedAccountIds = new Set(
		world.accounts
			.filter((account) => account.muted?.value)
			.map((account) => account.accountId),
	);

	let changedElsewhere = false;
	const outbox = new Map(
		world.outbox.map((message) => [message.outboxMessageId, message]),
	);
	const put = (messageIds: readonly string[], mailboxId?: string) => {
		if (!options.remembersMoves) return;
		for (const row of world.threads) {
			if (!messageIds.includes(row.messageId)) continue;
			const trash = world.accounts
				.find((account) => account.accountId === row.accountId)
				?.folderAppointments.find(({ role }) => role === "Trash")?.mailboxId;
			row.mailboxId = mailboxId ?? trash ?? row.mailboxId;
		}
	};
	const trashOf = (accountId: unknown) =>
		world.mailboxes.find(
			(mailbox) =>
				mailbox.accountId === accountId &&
				mailbox.specialUse?.includes("Trash"),
		);
	let draftsCreated = 0;
	let userSettings = world.userSettings;
	const refuseSave = () =>
		HttpResponse.json(
			{ status: 409, message: "The mail server did not accept the draft." },
			{ status: 409 },
		);

	const refuseDiscard = () =>
		HttpResponse.json(
			{ status: 409, message: "The draft is already gone." },
			{ status: 409 },
		);

	const threadsOfLabel = (labelId: string) => {
		const folderIds = new Set(
			world.labels
				.filter((label) => label.labelId === labelId)
				.flatMap((label) =>
					label.folders.flatMap((folder) =>
						folder.state === "Missing" ? [] : [folder.mailboxId],
					),
				),
		);
		return world.threads.filter(
			(row) =>
				folderIds.has(row.mailboxId) ||
				row.labels?.some((label) => label.labelId === labelId),
		);
	};

	return [
		// Off self-host, or with self sign-up open, the server has no People page.
		http.get(`${API}/people`, () =>
			HttpResponse.json<PeopleOperationsListPeopleErrors[404]>(
				{ code: "not_found", message: "Not found" },
				{ status: 404 },
			),
		),
		http.get(`${API}/config`, () =>
			options.config === "holds"
				? pending()
				: HttpResponse.json<RemitImapConfigDescriptionResponse>(
						makeConfig(world.accounts, {
							signInProviders: world.signInProviders,
						}),
					),
		),
		http.patch(
			`${API}/accounts/:accountId/mailboxes/:mailboxId`,
			({ params }) => {
				const mailbox = world.mailboxes.find(
					(candidate) => candidate.mailboxId === params.mailboxId,
				);
				if (!mailbox)
					return HttpResponse.json(
						{ status: 404, message: "Mailbox not found" },
						{ status: 404 },
					);
				return HttpResponse.json<MailboxDetailOperationsRenameMailboxResponse>(
					mailbox,
				);
			},
		),
		http.get(`${API}/sidebar`, () =>
			HttpResponse.json<SidebarOperationsListSidebarResponse>(
				makeSidebar(
					world.mailboxes,
					world.labels.map((label) => ({
						...label,
						unreadCount: threadsOfLabel(label.labelId).filter(
							(row) => !row.isRead,
						).length,
					})),
				),
			),
		),
		http.patch(`${API}/accounts/:accountId`, ({ params }) => {
			const account = world.accounts.find(
				(candidate) => candidate.accountId === params.accountId,
			);
			if (!account)
				return HttpResponse.json(
					{ status: 404, message: "Account not found" },
					{ status: 404 },
				);
			return HttpResponse.json<AccountDetailOperationsUpdateAccountResponse>(
				account,
			);
		}),
		http.delete(
			`${API}/accounts/:accountId`,
			() => new HttpResponse(null, { status: 204 }),
		),
		http.post(`${API}/accounts/oauth/:provider/start`, () =>
			HttpResponse.json<OAuthOperationsOauthStartResponse>({
				authorizationUrl: "#sign-in",
			}),
		),
		http.delete(
			`${API}/accounts/:accountId/sign-in`,
			() => new HttpResponse(null, { status: 204 }),
		),
		http.get(`${API}/addresses/search`, ({ request }) => {
			const params = new URL(request.url).searchParams;
			const needle = (params.get("q") ?? "").toLowerCase();
			const flag = params.get("flag");
			return HttpResponse.json<AddressOperationsSearchAddressesResponse>({
				items: world.addresses.filter(
					(address) =>
						(address.normalizedEmail.includes(needle) ||
							(address.displayName ?? "").toLowerCase().includes(needle)) &&
						(flag === null ||
							Object.entries(address.flags ?? {}).some(
								([name, state]) => name === flag && state?.value === true,
							)),
				),
			});
		}),
		http.patch(`${API}/addresses/:addressId`, ({ params }) => {
			const address = world.addresses.find(
				(candidate) => candidate.addressId === params.addressId,
			);
			if (!address)
				return HttpResponse.json(
					{ status: 404, message: "Address not found" },
					{ status: 404 },
				);
			return HttpResponse.json<AddressDetailOperationsUpdateAddressResponse>(
				address,
			);
		}),
		http.get(`${API}/accounts/:accountId/sync/status`, ({ params }) =>
			HttpResponse.json<SyncOperationsGetSyncStatusResponse>({
				accountId: String(params.accountId),
				syncPhase: "complete",
				mailboxes: world.mailboxes
					.filter((mailbox) => mailbox.accountId === params.accountId)
					.map((mailbox) => ({
						mailboxId: mailbox.mailboxId,
						fullPath: mailbox.fullPath,
						phase: "complete",
						messagesTotal: mailbox.messageCount,
						messagesSynced: mailbox.messageCount,
						highWaterMarkUid: mailbox.highWaterMarkUid,
						lastSyncedAt: mailbox.lastMessageSyncAt || undefined,
					})),
			}),
		),
		http.get(`${API}/accounts/:accountId/trash`, ({ params }) => {
			const messageCount = trashOf(params.accountId)?.messageCount ?? 0;
			return HttpResponse.json<TrashOperationsGetTrashResponse>({
				messageCount,
				arrivingCount: 0,
				confirmation: `${messageCount}-counted`,
			});
		}),
		http.post(`${API}/accounts/:accountId/trash/empty`, async ({ params }) => {
			await delay(400);
			const trash = trashOf(params.accountId);
			const deletedCount = trash?.messageCount ?? 0;
			if (trash) trash.messageCount = 0;
			world.threads = world.threads.filter(
				(row) => row.mailboxId !== trash?.mailboxId,
			);
			return HttpResponse.json<TrashOperationsEmptyTrashResponse>({
				deletedCount,
			});
		}),
		http.get(`${API}/accounts/:accountId/labels`, () =>
			HttpResponse.json<LabelOperationsListLabelsResponse>({
				items: world.labels,
			}),
		),
		http.get(`${API}/accounts/:accountId/filters`, () =>
			HttpResponse.json<FilterOperationsListFiltersResponse>({ items: [] }),
		),
		http.post(`${API}/accounts/:accountId/sync`, () =>
			HttpResponse.json<SyncOperationsTriggerSyncResponse>({
				triggered: false,
				message: "Already up to date",
				requestedAt: Date.now(),
			}),
		),
		http.get(`${API}/messages/:messageId/calendar-suggestions`, () =>
			HttpResponse.json<MessageCalendarSuggestionOperationsListMessageCalendarSuggestionsResponse>(
				{ items: [] },
			),
		),
		http.get(`${API}/messages/:messageId`, ({ params }) => {
			const row = byMessageId.get(String(params.messageId));
			if (!row)
				return HttpResponse.json(
					{ status: 404, message: "Message not found" },
					{ status: 404 },
				);
			return HttpResponse.json<RemitImapDescribeMessageResponse>(
				describe(
					row,
					world.accounts.find(({ accountId }) => accountId === row.accountId),
					world.bodies[row.messageId],
					world.files[row.messageId],
				),
			);
		}),
		http.patch(
			`${API}/messages/:messageId/flags`,
			async ({ params, request }) => {
				const row = byMessageId.get(String(params.messageId));
				if (!row)
					return HttpResponse.json(
						{ message: "Message not found" },
						{ status: 404 },
					);
				const input =
					(await request.json()) as MessageOperationsUpdateMessageFlagsData["body"];
				row.isRead = input.isRead ?? row.isRead;
				row.hasStars = input.isStarred ?? row.hasStars;
				return HttpResponse.json<MessageOperationsUpdateMessageFlagsResponse>({
					messageId: row.messageId,
					isRead: row.isRead,
					isStarred: row.hasStars,
				});
			},
		),
		http.post(`${API}/messages/flags`, () =>
			HttpResponse.json<MessageBulkOperationsUpdateFlagsResponse>({
				successCount: 1,
				failureCount: 0,
			}),
		),
		http.post(`${API}/messages/labels`, async ({ request }) => {
			const { messageIds, labelId } =
				(await request.json()) as MessageBulkOperationsUpdateMessageLabelsData["body"];
			const label = world.labels.find((one) => one.labelId === labelId);
			for (const messageId of messageIds) {
				const row = byMessageId.get(messageId);
				if (row && label) row.labels = [label];
			}
			return HttpResponse.json<MessageBulkOperationsUpdateMessageLabelsResponse>(
				{ successCount: messageIds.length, failureCount: 0 },
			);
		}),
		http.post(`${API}/messages/delete`, async ({ request }) => {
			const { messageIds } =
				(await request.json()) as MessageBulkOperationsDeleteMessagesData["body"];
			put(messageIds);
			return HttpResponse.json<MessageBulkOperationsDeleteMessagesResponse>({
				successCount: messageIds.length,
				failureCount: 0,
			});
		}),
		http.post(`${API}/messages/move`, async ({ request }) => {
			const { messageIds, destinationMailboxId } =
				(await request.json()) as MessageBulkOperationsMoveMessagesData["body"];
			put(messageIds, destinationMailboxId);
			return HttpResponse.json<MessageBulkOperationsMoveMessagesResponse>({
				successCount: messageIds.length,
				failureCount: 0,
			});
		}),
		http.post(`${API}/accounts/:accountId/organize/preview`, ({ params }) => {
			const matched = world.threads.filter(
				(row) => row.accountId === params.accountId,
			);
			return HttpResponse.json<OrganizeOperationsPreviewOrganizeResponse>({
				matchedCount: matched.length,
				messageIds: matched.map((row) => row.messageId),
				startPosition: "counted",
				nextPosition: "",
			});
		}),
		http.get(
			"/content/accounts/:accountConfigId/:accountId/messages/:messageId/parts/*",
			({ params }) =>
				HttpResponse.text(
					world.bodies[String(params.messageId)] ??
						byMessageId.get(String(params.messageId))?.snippet ??
						"",
				),
		),
		http.get(`${API}/threads/:threadId/messages`, ({ request, params }) => {
			const asked = new URL(request.url).searchParams;
			if (options.holdLaterPages && asked.has("continuationToken"))
				return pending();
			const { items = [], continuationToken } = listing(
				world.threads.filter((row) => row.threadId === params.threadId),
				asked,
				{ pageSize: CONVERSATION_PAGE },
			);
			return HttpResponse.json<ThreadDetailOperationsListThreadMessagesResponse>(
				{ items, continuationToken },
			);
		}),
		http.get(`${API}/threads`, ({ request }) => {
			const params = new URL(request.url).searchParams;
			const searching = params.has("query");
			const labelId = params.get("labelId");
			const starred = params.get("starred") === "true";
			const leftOut = leftOutIds(starred);
			const scope = (
				labelId
					? threadsOfLabel(labelId)
					: world.threads.filter(
							(row) => searching || starred || inboxIds.has(row.mailboxId),
						)
			).filter(
				(row) =>
					!mutedAccountIds.has(row.accountId) && !leftOut.has(row.mailboxId),
			);
			if (options.holdLaterPages && params.has("continuationToken"))
				return pending();
			if (searching && options.search === "holds") return pending();
			return HttpResponse.json(listing(narrow(scope, params), params, options));
		}),
		http.get(
			`${API}/mailboxes/:mailboxId/threads/search`,
			({ request, params }) => {
				const search = new URL(request.url).searchParams;
				if (search.has("query") && options.search === "holds") return pending();
				return HttpResponse.json(
					listing(
						narrow(
							world.threads.filter((row) => row.mailboxId === params.mailboxId),
							search,
						),
						search,
						options,
					),
				);
			},
		),
		http.get(`${API}/mailboxes/:mailboxId/threads`, ({ params }) =>
			HttpResponse.json<ThreadOperationsListThreadsResponse>({
				items: newestFirst(
					world.threads.filter((row) => row.mailboxId === params.mailboxId),
				),
			}),
		),
		http.get(`${API}/outbox`, ({ request }) => {
			const asked = new URL(request.url).searchParams.getAll("status");
			return HttpResponse.json<OutboxOperationsListOutboxMessagesResponse>({
				items: [...outbox.values()].filter(
					({ status }) => asked.length === 0 || asked.includes(status),
				),
			});
		}),
		http.post(`${API}/outbox`, async ({ request }) => {
			if (options.draftSave === "refused") return refuseSave();
			const input = (await request.json()) as RemitImapCreateOutboxMessageInput;
			draftsCreated += 1;
			const account = world.accounts.find(
				(candidate) => candidate.accountId === input.accountId,
			);
			const created: RemitImapOutboxMessageResponse = {
				outboxMessageId: `out-created-${draftsCreated}`,
				accountId: input.accountId,
				fromAddress: account?.email ?? "",
				fromName: account?.displayName,
				toAddresses: input.toAddresses,
				ccAddresses: input.ccAddresses ?? [],
				bccAddresses: input.bccAddresses ?? [],
				subject: input.subject,
				textBody: input.textBody,
				htmlBody: input.htmlBody,
				references: input.references ?? [],
				missingOriginalId: input.missingOriginalId,
				status: "draft",
				createdAt: Date.UTC(2026, 8, 24, 13, 0),
				updatedAt: Date.UTC(2026, 8, 24, 13, 0),
				attachments: [],
			};
			outbox.set(created.outboxMessageId, created);
			return HttpResponse.json<RemitImapOutboxMessageResponse>(created);
		}),
		http.get(`${API}/outbox/:outboxMessageId`, ({ params }) => {
			const message = outbox.get(String(params.outboxMessageId));
			if (!message)
				return HttpResponse.json(
					{ status: 404, message: "Outbox message not found" },
					{ status: 404 },
				);
			if (options.changedElsewhere && !changedElsewhere) {
				changedElsewhere = true;
				outbox.set(message.outboxMessageId, {
					...message,
					textBody: options.changedElsewhere,
				});
			}
			// The composer has read it by then.
			if (options.deletedElsewhere) outbox.delete(message.outboxMessageId);
			return HttpResponse.json<RemitImapOutboxMessageResponse>(message);
		}),
		http.patch(
			`${API}/outbox/:outboxMessageId`,
			async ({ params, request }) => {
				if (options.draftSave === "refused") return refuseSave();
				const id = String(params.outboxMessageId);
				const current = outbox.get(id);
				if (!current)
					return HttpResponse.json(
						{ status: 404, message: "Outbox message not found" },
						{ status: 404 },
					);
				const input =
					(await request.json()) as RemitImapUpdateOutboxMessageInput;
				const {
					attachmentIds,
					missingOriginalId = current.missingOriginalId,
					...fields
				} = input;
				const updated: RemitImapOutboxMessageResponse = {
					...current,
					...fields,
					missingOriginalId: missingOriginalId ?? undefined,
					attachments: current.attachments.filter(
						({ outboxAttachmentId }) =>
							attachmentIds?.includes(outboxAttachmentId) ?? true,
					),
					status: "draft",
				};
				outbox.set(id, updated);
				return HttpResponse.json<RemitImapOutboxMessageResponse>(updated);
			},
		),
		http.post(
			`${API}/outbox/:outboxMessageId/attachments/from-message`,
			async ({ params, request }) => {
				if (options.forwardFile === "holds") return pending();
				if (options.forwardFile === "unanswered") return HttpResponse.error();
				const { messageId, partPath } =
					(await request.json()) as RemitImapCopyOutboxAttachmentInput;
				const id = String(params.outboxMessageId);
				if (options.forwardFile === "draftIsGone") outbox.delete(id);
				const draft = outbox.get(id);
				const row = byMessageId.get(messageId);
				const part =
					row &&
					bodyPartsOf(row, undefined)
						.concat(world.files[messageId] ?? [])
						.find((candidate) => candidate.partPath === partPath);
				if (!draft || !part)
					return HttpResponse.json(
						{ code: "not_found", message: "Not found" },
						{ status: 404 },
					);
				const filename = part.dispositionFilename ?? "picture-1.png";
				if (part.sizeOctets > MAX_MESSAGE_BYTES)
					return HttpResponse.json(
						{
							code: "attachment_rejected",
							reason: "FileTooLarge",
							message: `"${filename}" is over the 25.0 MB a message can carry.`,
							limitBytes: MAX_MESSAGE_BYTES,
							usedBytes: 0,
						},
						{ status: 413 },
					);
				const copy: RemitImapOutboxAttachmentResponse = {
					outboxAttachmentId: copiedAttachmentId(id, messageId, partPath),
					outboxMessageId: id,
					filename,
					contentType: `${part.mediaType}/${part.mediaSubtype}`.toLowerCase(),
					sizeBytes: part.sizeOctets,
					contentId: `${partPath}@files.example`,
					contentUrl: part.contentUrl,
					state: "Stored",
				};
				outbox.set(id, {
					...draft,
					attachments: [
						...draft.attachments.filter(
							({ outboxAttachmentId }) =>
								outboxAttachmentId !== copy.outboxAttachmentId,
						),
						copy,
					],
				});
				return HttpResponse.json<RemitImapOutboxAttachmentResponse>(copy);
			},
		),
		http.post(`${API}/outbox/:outboxMessageId/send`, ({ params }) => {
			if (options.send === "holds") return pending();
			if (options.send === "unanswered") return HttpResponse.error();
			const id = String(params.outboxMessageId);
			const current = outbox.get(id);
			if (!current)
				return HttpResponse.json(
					{ status: 404, message: "Outbox message not found" },
					{ status: 404 },
				);
			const queued: RemitImapOutboxMessageResponse = {
				...current,
				status: "queued",
				lastError: undefined,
			};
			outbox.set(id, queued);
			return HttpResponse.json<RemitImapOutboxMessageResponse>(queued);
		}),
		http.delete(`${API}/outbox/:outboxMessageId`, ({ params }) => {
			if (options.draftDiscard === "refused") return refuseDiscard();
			outbox.delete(String(params.outboxMessageId));
			return new HttpResponse(null, { status: 204 });
		}),
		http.get(`${API}/calendars`, () => {
			if (options.calendars === "holds") return pending();
			return options.calendars === "fails"
				? HttpResponse.error()
				: HttpResponse.json<CalendarOperationsListCalendarsResponse>({
						items: [...world.calendars, ...addedCalendars].map((calendar) =>
							calendar.source === "Subscribed"
								? {
										...calendar,
										subscriptionCheckedAt: Math.max(
											calendar.subscriptionCheckedAt,
											feedsReadAt,
										),
										syncSequence: calendar.syncSequence + Number(feedsChanged),
									}
								: calendar,
						),
					});
		}),
		http.post(`${API}/calendars/refresh`, () => {
			const requestedAt = Date.now();
			setTimeout(() => readFeeds(requestedAt), 500);
			return HttpResponse.json<RemitImapRefreshCalendarsResponse>(
				{ requestedAt },
				{ status: 202 },
			);
		}),
		http.post(`${API}/calendars`, async ({ request }) => {
			if (options.subscribe === "holds") return pending();
			await delay(options.subscribeTakes ?? 0);
			if (options.subscribe === "refused")
				return HttpResponse.json(
					{
						code: "subscription_unreachable",
						message: "the calendar was not created",
						details: options.refusedFor,
					},
					{ status: 400 },
				);
			if (options.subscribe === "tooLarge")
				return HttpResponse.json(
					{
						code: "subscription_too_large",
						message:
							"the calendar was not created: the feed is larger than 2.5 MB",
						details: { maxMegabytes: "2.5" },
					},
					{ status: 400 },
				);
			const input = (await request.json()) as RemitImapCreateCalendarInput;
			if (options.subscribe === "invalid")
				return HttpResponse.json(
					{
						code: "invalid_subscription_url",
						message: `not an address: ${input.subscriptionUrl}`,
						details: options.refusedFor,
					},
					{ status: 400 },
				);
			const added = subscribedCalendar(input, addedCalendars.length);
			addedCalendars.push(added);
			addedEvents.push(
				...world.feedEvents.map((event) => ({
					...event,
					calendarId: added.calendarId,
				})),
			);
			return HttpResponse.json<RemitImapCalendarResponse>(added, {
				status: 201,
			});
		}),
		http.get(`${API}/calendar-changes`, () =>
			HttpResponse.json<RemitImapOpenCalendarChangeList>({
				items: world.calendarChanges,
			}),
		),
		http.get(`${API}/calendar-events`, ({ request }) => {
			if (options.calendarEvents === "holds") return pending();
			return options.calendarEvents === "fails"
				? HttpResponse.error()
				: HttpResponse.json<CalendarEventOperationsListCalendarEventsResponse>({
						items: instancesWithin(
							new URL(request.url),
							[...world.calendarEvents, ...addedEvents],
							({ start }) => start,
						),
					});
		}),
		http.get(`${API}/calendar-free-busy`, ({ request }) =>
			HttpResponse.json<CalendarFreeBusyOperationsListCalendarFreeBusyResponse>(
				{
					items: instancesWithin(
						new URL(request.url),
						[...world.calendarEvents, ...addedEvents],
						({ start }) => start,
					).map(({ start, end }) => ({ start, end })),
				},
			),
		),
		http.get(`${API}/calendar-events/:calendarObjectId`, ({ params }) => {
			const resource = world.calendarResources.find(
				(candidate) =>
					candidate.calendarObjectId === String(params.calendarObjectId),
			);
			if (!resource)
				return HttpResponse.json(
					{ status: 404, message: "Calendar event not found" },
					{ status: 404 },
				);
			return HttpResponse.json<CalendarEventDetailOperationsGetCalendarEventResponse>(
				resource,
			);
		}),
		http.get(`${API}/calendar-tasks`, ({ request }) =>
			HttpResponse.json<CalendarTaskOperationsListCalendarTasksResponse>({
				items: instancesWithin(
					new URL(request.url),
					world.calendarTasks,
					({ dueAt }) => dueAt,
				),
			}),
		),
		http.get(`${API}/calendar-tasks/:calendarTaskId`, ({ params }) => {
			const task = world.calendarTasks.find(
				(candidate) => candidate.calendarTaskId === params.calendarTaskId,
			);
			return HttpResponse.json<CalendarTaskDetailOperationsGetCalendarTaskResponse>(
				task,
			);
		}),
		http.get(`${API}/calendar-suggestions`, ({ request }) => {
			const state = new URL(request.url).searchParams.get("state");
			return HttpResponse.json<CalendarSuggestionOperationsListCalendarSuggestionsResponse>(
				{
					items: world.calendarSuggestions.filter(
						(suggestion) => suggestion.state === state,
					),
				},
			);
		}),
		http.get(`${API}/me/quarantine`, () =>
			HttpResponse.json<MeOperationsListQuarantineResponse>({
				entries: world.quarantine,
				warnings: world.syncWarnings,
				warningsTotal: world.syncWarningsTotal,
			}),
		),
		http.get(`${API}/me/vip-suggestions`, () =>
			HttpResponse.json<MeOperationsListVipSuggestionsResponse>({
				suggestions: world.vipSuggestions,
			}),
		),
		http.get(`${API}/system/update`, () =>
			HttpResponse.json<SystemOperationsGetSystemUpdateResponse>(
				world.systemUpdate,
			),
		),
		http.get(`${API}/settings`, () => HttpResponse.json(userSettings)),
		http.patch(`${API}/settings`, async ({ request }) => {
			const input = (await request.json()) as RemitImapUpdateUserSettingsInput;
			userSettings = {
				...userSettings,
				spam: {
					...userSettings.spam,
					spamPlacement:
						input.spamPlacementSpam ?? userSettings.spam.spamPlacement,
					phishingPlacement:
						input.spamPlacementPhishing ?? userSettings.spam.phishingPlacement,
				},
			};
			return HttpResponse.json(userSettings);
		}),
		http.get(`${API}/classification-stats`, () =>
			HttpResponse.json(world.classifierStats),
		),
		http.post(
			`${API}/accounts/:accountId/messages/rescan`,
			async ({ request }) => {
				const input = (await request.json()) as RemitImapRescanInput;
				return HttpResponse.json<RemitImapRescanResult>({
					successful: input.messageIds.flatMap((messageId) => {
						const row = byMessageId.get(messageId);
						return row
							? [
									{
										messageId,
										verdict: row.spamVerdict,
										labels: [],
										moved: false,
									},
								]
							: [];
					}),
					failed: input.messageIds
						.filter((messageId) => !byMessageId.has(messageId))
						.map((messageId) => ({
							messageId,
							code: "NotFound" as const,
							retryable: false,
						})),
				});
			},
		),
		http.post(`${API}/messages/not-spam`, () =>
			HttpResponse.json<RemitImapSpamReportBulkResult>({
				successCount: 1,
				failureCount: 0,
			}),
		),
		http.post(`${API}/messages/report-spam`, () =>
			HttpResponse.json<RemitImapSpamReportBulkResult>({
				successCount: 1,
				failureCount: 0,
			}),
		),
		http.all(`${API}/*`, ({ request }) =>
			HttpResponse.json(
				{
					status: 501,
					message: `No story handler for ${request.method} ${new URL(request.url).pathname}`,
				},
				{ status: 501 },
			),
		),
	];
};
