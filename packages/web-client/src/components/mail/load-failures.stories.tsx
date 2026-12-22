import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import {
	composeWorld,
	messageUrl,
} from "../../mocks/story-frame/compose-world";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";

const world = composeWorld();
const routeLoad = { timeout: 5000 };
let reachable = false;

const lostUntilReachable = (path: string) =>
	http.get(path, () => (reachable ? undefined : HttpResponse.error()));

/**
 * A read that failed says so where its result would have been, with a retry
 * beside it. The rest of the screen stays usable.
 */
const meta = {
	title: "Playground/Shipped/Mail/Load failures",
	component: AppStory,
	beforeEach: () => {
		reachable = false;
	},
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "desktop", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const retryRecovers =
	(
		title: string,
		recovered: (page: ReturnType<typeof within>) => Promise<HTMLElement>,
	): Story["play"] =>
	async ({ canvasElement }) => {
		const page = within(canvasElement);
		const alert = (await page.findByText(title, {}, routeLoad)).closest(
			'[role="alert"]',
		) as HTMLElement;
		await expect(alert).toBeVisible();
		reachable = true;
		await userEvent.click(within(alert).getByRole("button", { name: "Retry" }));
		await expect(await recovered(page)).toBeVisible();
		await expect(page.queryByText(title)).toBeNull();
	};

export const List: Story = {
	args: { url: "/mail/inbox" },
	parameters: {
		msw: {
			handlers: [lostUntilReachable("/api/threads"), ...mailHandlers(world)],
		},
	},
};

export const ListRecovers: Story = {
	...List,
	tags: ["!dev"],
	play: retryRecovers("Couldn't load messages", (page) =>
		page.findByText("Q3 planning", {}, routeLoad),
	),
};

export const Conversation: Story = {
	args: { url: messageUrl("q3-planning") },
	parameters: {
		msw: {
			handlers: [
				lostUntilReachable("/api/threads/:threadId/messages"),
				...mailHandlers(world),
			],
		},
	},
};

export const ConversationRecovers: Story = {
	...Conversation,
	tags: ["!dev"],
	play: retryRecovers("Couldn't load this conversation", async (page) =>
		within(
			await page.findByTestId("conversation-messages", {}, routeLoad),
		).findByText("Ada Lovelace"),
	),
};

/** On a phone the conversation is the whole screen, so its bar leads back. */
export const ConversationOnThePhone: Story = {
	...Conversation,
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await page.findByText("Couldn't load this conversation", {}, routeLoad);
		await userEvent.click(
			page.getByRole("button", { name: "Back to messages" }),
		);
		await expect(
			await page.findByText("Q3 planning", {}, routeLoad),
		).toBeVisible();
	},
};

export const Account: Story = {
	args: { url: "/mail/inbox" },
	parameters: {
		msw: {
			handlers: [lostUntilReachable("/api/config"), ...mailHandlers(world)],
		},
	},
};
