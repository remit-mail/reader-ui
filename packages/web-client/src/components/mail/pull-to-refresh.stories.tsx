import type {
	SyncOperationsGetSyncStatusResponse,
	SyncOperationsTriggerSyncResponse,
} from "@remit/api-http-client/types.gen.ts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, waitFor, within } from "storybook/test";
import { __resetStaleAccountSyncGuard } from "../../hooks/useStaleAccountSync";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	mailboxIdFor,
	mailWorld,
	PERSONAL,
	WORK,
} from "../../mocks/story-frame/mail-world";
import { pullDown } from "../../mocks/story-frame/touch";
import { makeLabel } from "../../test-support/fixtures";

const world = mailWorld();
const travel = makeLabel({ labelId: "lbl-travel", name: "Travel" });
/** The work account is muted, and "Signed lease attached" has a label. */
const mutedWorld = mailWorld({
	accounts: world.accounts.map((account) =>
		account.accountId === WORK
			? { ...account, muted: { value: true, setAt: 0 } }
			: account,
	),
	labels: [travel],
	threads: world.threads.map((row) =>
		row.subject === "Signed lease attached"
			? { ...row, labels: [travel] }
			: row,
	),
});
const synced: string[] = [];

/** The server takes the request, and its round ends as `syncPhase`. */
const syncRound = (
	syncPhase: SyncOperationsGetSyncStatusResponse["syncPhase"],
) => {
	let requestedAt = Date.now();
	return [
		http.post("/api/accounts/:accountId/sync", ({ params }) => {
			synced.push(String(params.accountId));
			requestedAt = Date.now();
			return HttpResponse.json<SyncOperationsTriggerSyncResponse>({
				triggered: true,
				message: "",
				requestedAt,
			});
		}),
		http.get("/api/accounts/:accountId/sync/status", ({ params }) =>
			HttpResponse.json<SyncOperationsGetSyncStatusResponse>({
				accountId: String(params.accountId),
				syncPhase,
				syncRequestedAt: requestedAt,
				mailboxes: [],
			}),
		),
	];
};

const meta = {
	title: "Mail/Pull to refresh",
	component: AppStory,
	parameters: {
		layout: "fullscreen",
		msw: {
			handlers: [...syncRound("complete"), ...mailHandlers(world)],
		},
	},
	globals: { viewport: { value: "mobile", isRotated: false } },
	// The app syncs every account when it opens, once for all stories on a page.
	beforeEach: () => {
		__resetStaleAccountSyncGuard();
		synced.length = 0;
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const pulls =
	(text: string, ...accountIds: string[]): Story["play"] =>
	async ({ canvasElement }) => {
		const inList = await within(canvasElement).findByText(text);
		await expect(
			within(canvasElement).queryByRole("button", { name: /^Refresh/ }),
		).toBeNull();
		await waitFor(() => expect(synced).toHaveLength(world.accounts.length));
		synced.length = 0;
		pullDown(inList);
		await waitFor(() => expect(synced).toEqual(accountIds));
	};

export const Drafts: Story = {
	args: { url: `/mail/${mailboxIdFor(PERSONAL, "Drafts")}` },
	play: pulls("On the server", PERSONAL),
};

/** A pull syncs the account the folder is in, not the first one. */
export const SecondAccount: Story = {
	name: "Second account",
	args: { url: `/mail/${mailboxIdFor(WORK, "Inbox")}` },
	play: pulls("Q3 planning", WORK),
};

/** The list that every account feeds syncs every account. */
export const UnifiedInbox: Story = {
	name: "Unified inbox",
	args: { url: "/mail/inbox" },
	play: pulls("Q3 planning", PERSONAL, WORK),
};

/** Starred lists the mail of muted accounts too, so a pull syncs every account. */
export const Starred: Story = {
	args: { url: "/mail/flagged" },
	parameters: {
		msw: { handlers: [...syncRound("complete"), ...mailHandlers(mutedWorld)] },
	},
	play: pulls("Q3 planning", PERSONAL, WORK),
};

/** So does a label. */
export const Label: Story = {
	args: { url: `/mail/label/${travel.labelId}` },
	parameters: Starred.parameters,
	play: pulls("Signed lease attached", PERSONAL, WORK),
};

const saysItFailed: Story["play"] = async (context) => {
	await pulls("Q3 planning", PERSONAL, WORK)?.(context);
	await expect(
		await within(document.body).findByText("Couldn't check for new mail"),
	).toBeVisible();
};

/** Nothing else on the screen says that a pull didn't work. */
export const Refused: Story = {
	args: { url: "/mail/inbox" },
	parameters: {
		msw: {
			handlers: [
				http.post("/api/accounts/:accountId/sync", ({ params }) => {
					synced.push(String(params.accountId));
					return HttpResponse.json(
						{ message: "Too many requests" },
						{ status: 429 },
					);
				}),
				...mailHandlers(world),
			],
		},
	},
	play: saysItFailed,
};

/** The server took the request, and then couldn't reach the mail server. */
export const FailedLater: Story = {
	name: "Failed later",
	args: { url: "/mail/inbox" },
	parameters: {
		msw: { handlers: [...syncRound("error"), ...mailHandlers(world)] },
	},
	play: saysItFailed,
};
