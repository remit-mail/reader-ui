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

const world = mailWorld();
const synced: string[] = [];

const meta = {
	title: "Mail/Pull to refresh",
	component: AppStory,
	parameters: {
		layout: "fullscreen",
		msw: {
			handlers: [
				http.post("/api/accounts/:accountId/sync", ({ params }) => {
					synced.push(String(params.accountId));
					return HttpResponse.json({ triggered: true, message: "" });
				}),
				...mailHandlers(world),
			],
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
	(text: string, accountId: string): Story["play"] =>
	async ({ canvasElement }) => {
		const inList = await within(canvasElement).findByText(text);
		await waitFor(() => expect(synced).toHaveLength(world.accounts.length));
		synced.length = 0;
		pullDown(inList);
		await waitFor(() => expect(synced).toEqual([accountId]));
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
