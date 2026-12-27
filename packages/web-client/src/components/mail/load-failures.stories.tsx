import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import {
	composeWorld,
	messageUrl,
} from "../../mocks/story-frame/compose-world";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	mailboxIdFor,
	mailWorld,
	newsletterBacklog,
	PERSONAL,
} from "../../mocks/story-frame/mail-world";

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

const failsToSearch = http.get("/api/threads", ({ request }) =>
	new URL(request.url).searchParams.has("query") && !reachable
		? new HttpResponse(null, { status: 500 })
		: undefined,
);

export const PhoneSearchRecovers: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox" },
	globals: { viewport: { value: "mobile", isRotated: false } },
	parameters: { msw: { handlers: [failsToSearch, ...mailHandlers(world)] } },
	play: async (context) => {
		const page = within(context.canvasElement);
		await page.findByText("Q3 planning", {}, routeLoad);
		await userEvent.click(page.getByRole("button", { name: "Search" }));
		await userEvent.type(page.getByLabelText("Search mail"), "planning");
		await retryRecovers("Couldn't load messages", () =>
			page.findByRole("button", { name: "Make this a filter" }, routeLoad),
		)?.(context);
	},
};

const losesNextPage = http.get(
	"/api/mailboxes/:mailboxId/threads/search",
	({ request }) =>
		new URL(request.url).searchParams.has("continuationToken")
			? HttpResponse.error()
			: undefined,
);

export const SearchKeepsItsTotal: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${mailboxIdFor(PERSONAL, "Inbox")}?q=notes` },
	parameters: {
		msw: {
			handlers: [
				losesNextPage,
				...mailHandlers(mailWorld({ threads: newsletterBacklog(14) }), {
					pageSize: 5,
				}),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const page = within(canvasElement);
		await page.findByText(/Couldn't load more mail/, {}, routeLoad);
		await expect(
			await page.findByText(/^14 results for/, {}, routeLoad),
		).toBeVisible();
	},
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
		).findByText("Ada Fennimore"),
	),
};

export const Account: Story = {
	args: { url: "/mail/inbox" },
	parameters: {
		msw: {
			handlers: [lostUntilReachable("/api/config"), ...mailHandlers(world)],
		},
	},
};
