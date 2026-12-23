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
} from "../../mocks/story-frame/mail-world";
import { pullDown } from "../../mocks/story-frame/touch";

const world = mailWorld();
const synced: string[] = [];

const meta = {
	title: "Mail/Drafts pulled down",
	component: AppStory,
	args: { url: `/mail/${mailboxIdFor(PERSONAL, "Drafts")}` },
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

/** The pull syncs the account the drafts are in. */
export const Phone: StoryObj<typeof meta> = {
	play: async ({ canvasElement }) => {
		const heading = await within(canvasElement).findByText("On the server");
		await waitFor(() => expect(synced).toHaveLength(world.accounts.length));
		synced.length = 0;
		pullDown(heading);
		await waitFor(() => expect(synced).toEqual([PERSONAL]));
	},
};
