/**
 * Fully-shaped API fixtures. Lives outside `src/` so it is not measured for
 * coverage. Every builder returns a complete generated type — no casts at the
 * call sites, so a contract change surfaces here once instead of in every test.
 */

import type {
	RemitImapAccountResponse,
	RemitImapConfigDescriptionResponse,
	RemitImapLabelResponse,
	RemitImapMailboxResponse,
	RemitImapThreadMessageResponse,
	RemitImapUserSettingsResponse,
} from "@remit/api-http-client/types.gen.ts";
import type { SyncFrom } from "../lib/sync-from";

export const makeMailbox = (
	overrides: Partial<RemitImapMailboxResponse> & {
		mailboxId: string;
		fullPath: string;
	},
): RemitImapMailboxResponse => ({
	accountId: "acc-1",
	namespaceType: "personal",
	namespacePrefix: "",
	hierarchyDelimiter: "/",
	messageCount: 0,
	unseenCount: 0,
	deletedCount: 0,
	lastSyncUid: 0,
	highWaterMarkUid: 0,
	lastMessageSyncAt: 0,
	syncStatus: "synced",
	syncFailureReason: "",
	statusRefused: false,
	createdAt: 0,
	updatedAt: 0,
	...overrides,
});

export const makeLabel = (
	overrides: Partial<RemitImapLabelResponse> & {
		labelId: string;
		name: string;
	},
): RemitImapLabelResponse => ({
	accountConfigId: "cfg-1",
	color: "Default",
	createdAt: 0,
	updatedAt: 0,
	filterCount: 0,
	folders: [],
	...overrides,
});

/** One page of the sidebar: the labels first, then the folders. */
export const makeSidebar = (
	folders: RemitImapMailboxResponse[],
	labels: (RemitImapLabelResponse & { unreadCount?: number })[] = [],
) => ({
	items: [
		...labels.map(({ filterCount: _, unreadCount = 0, ...label }) => ({
			...label,
			kind: "Label" as const,
			unreadCount,
		})),
		...folders.map((folder) => ({ ...folder, kind: "Folder" as const })),
	],
});

export const makeAccount = (
	overrides: Partial<RemitImapAccountResponse & SyncFrom> & {
		accountId: string;
	},
): RemitImapAccountResponse & SyncFrom => ({
	accountConfigId: "cfg-1",
	username: "alice@example.com",
	email: "alice@example.com",
	authType: "password",
	syncedServices: ["Mail"],
	// Goes with `SyncFrom`: the server has no months any more.
	syncMonths: 0,
	syncFrom: "",
	grantedScopes: [],
	imapHost: "imap.example.com",
	imapPort: 993,
	imapTls: true,
	imapStartTls: false,
	smtpEnabled: true,
	smtpHost: "smtp.example.com",
	smtpPort: 587,
	smtpTls: false,
	smtpStartTls: true,
	smtpUsername: "alice@example.com",
	isActive: true,
	connectionState: "authenticated",
	createdAt: 0,
	updatedAt: 0,
	folderAppointments: [],
	...overrides,
});

export const makeThreadMessage = (
	overrides: Partial<RemitImapThreadMessageResponse> & {
		messageId: string;
	},
): RemitImapThreadMessageResponse => ({
	threadId: "thread-1",
	threadMessageId: `tm-${overrides.messageId}`,
	accountConfigId: "cfg-1",
	mailboxId: "mbx-inbox",
	accountId: "acc-1",
	link: `/message/${overrides.messageId}`,
	subject: "Quarterly report",
	fromName: "Alice",
	fromEmail: "alice@example.com",
	sentDate: 1_767_225_600_000,
	snippet: "",
	category: "uncategorized",
	isRead: false,
	hasAttachment: false,
	star: "none",
	hasStars: false,
	isDeleted: false,
	status: "active",
	syncStatus: "pending",
	abandonedMutation: "none",
	senderTrust: "unknown",
	muted: false,
	spamVerdict: { state: "NotChecked" },
	spamCleared: false,
	createdAt: 0,
	updatedAt: 0,
	...overrides,
});

export const makeConfig = (
	accounts: RemitImapAccountResponse[],
	overrides: Partial<RemitImapConfigDescriptionResponse> = {},
): RemitImapConfigDescriptionResponse => ({
	accountConfig: {
		accountConfigId: "cfg-1",
		userId: "user-1",
		state: "active",
		createdAt: 0,
		updatedAt: 0,
	},
	accounts,
	buildCommit: "dev",
	signInProviders: [],
	...overrides,
});

export const makeUserSettings = (): RemitImapUserSettingsResponse => ({
	defaultInvitationSenderChosen: false,
	classificationPresets: [],
	classification: { state: "NotConfigured" },
	spam: {
		thresholds: { state: "Set", cleanBelow: 0.4, spamAt: 0.85 },
		spamPlacement: "MoveToSpam",
		phishingPlacement: "MoveToSpam",
	},
});
