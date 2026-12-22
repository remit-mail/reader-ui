import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	mailboxIdFor,
	mailWorld,
	WORK,
} from "../../mocks/story-frame/mail-world";

const world = mailWorld();
const inbox = `/mail/${mailboxIdFor(WORK, "Inbox")}`;
const openInInbox = `${inbox}/thread-q3-planning/msg-q3-planning`;
const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "mobile", isRotated: false } };

const meta = {
	title: "Playground/Shipped/Mail/Shell",
	component: AppStory,
	args: { url: "/mail/inbox/thread-q3-planning/msg-q3-planning" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
	globals: desktop,
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

const rows = (): HTMLElement[] =>
	Array.from(document.querySelectorAll<HTMLElement>("[data-list-row]"));

const conversation = () =>
	page().findByRole(
		"heading",
		{ level: 1, name: "Q3 planning" },
		{ timeout: 5000 },
	);

const refreshRequestedAt = new Map<string, number>();
export const RefreshFailed: Story = {
	beforeEach: () => {
		refreshRequestedAt.clear();
	},
	parameters: {
		msw: {
			handlers: [
				http.post("/api/accounts/:accountId/sync", ({ params }) => {
					const requestedAt = Date.now();
					refreshRequestedAt.set(String(params.accountId), requestedAt);
					return HttpResponse.json({
						triggered: true,
						message: "Sync requested",
						requestedAt,
					});
				}),
				http.get("/api/accounts/:accountId/sync/status", ({ params }) => {
					const syncRequestedAt = refreshRequestedAt.get(
						String(params.accountId),
					);
					return HttpResponse.json({
						accountId: params.accountId,
						syncRequestedAt,
						syncPhase: syncRequestedAt === undefined ? "complete" : "error",
						mailboxes: [],
					});
				}),
				...mailHandlers(world),
			],
		},
	},
	play: async () => {
		await expect(await conversation()).toBeVisible();
		await userEvent.click(
			await page().findByRole("button", { name: "Refresh all accounts" }),
		);
		await expect(
			await page().findByRole(
				"button",
				{ name: "Refresh all accounts — failed: Sync failed for this account" },
				{ timeout: 5000 },
			),
		).toBeVisible();
	},
};

export const Default: Story = {
	play: async () => {
		await expect(await conversation()).toBeVisible();
		await expect(page().getByRole("button", { name: "Compose" })).toBeVisible();
		await expect(page().getAllByLabelText("Search mail")).toHaveLength(1);
		await waitFor(() => expect(rows().length).toBeGreaterThan(1));
		const search = page().getByLabelText("Search mail").closest("header");
		if (!search) throw new Error("the search field is not inside a header");
		const sidebar = page().getByRole("complementary", { name: "Sidebar" });
		await expect(search.getBoundingClientRect().left).toBe(
			sidebar.getBoundingClientRect().right,
		);
		await expect(page().getByRole("link", { name: "Settings" })).toBeVisible();
	},
};

export const Inbox: Story = {
	args: { url: openInInbox },
	play: async () => {
		await expect(await conversation()).toBeVisible();
		await expect(await page().findByText("in:inbox")).toBeVisible();
		await expect(page().getByLabelText("Expand filters")).toBeVisible();
	},
};

const details = () => page().findByRole("dialog", { name: "Message details" });

export const MessageDetails: Story = {
	args: { url: `${openInInbox}#intelligence` },
	play: async () => {
		await expect(await conversation()).toBeVisible();
		await userEvent.click(
			within(await details()).getByRole("button", { name: "Close" }),
		);
		await waitFor(() => expect(page().queryByRole("dialog")).toBeNull());
		const show = page().getByRole("button", {
			name: "Show intelligence sidebar",
		});
		await userEvent.click(show);
		await expect(await details()).toBeVisible();
	},
};

export const SidebarFolded: Story = {
	beforeEach: () => {
		localStorage.setItem("fabric-sidebar", "collapsed");
		return () => localStorage.removeItem("fabric-sidebar");
	},
	play: async () => {
		await expect(await conversation()).toBeVisible();
		await userEvent.click(
			page().getByRole("button", { name: "Expand the sidebar" }),
		);
		await expect(
			await page().findByRole("button", { name: "Collapse the sidebar" }),
		).toBeVisible();
	},
};

export const NoThreadOpen: Story = {
	args: { url: "/mail/flagged" },
	play: async () => {
		await expect(await page().findByText("Invoice #1042")).toBeVisible();
		await expect(page().getByText("Select a thread to read")).toBeVisible();
		await expect(
			page().getByRole("button", { name: "Show intelligence sidebar" }),
		).toBeDisabled();
	},
};

export const TwoPane: Story = {
	args: { url: openInInbox },
	globals: { viewport: { value: "twoPane", isRotated: false } },
	play: async () => {
		await expect(await conversation()).toBeVisible();
		await expect(page().getByRole("button", { name: "Compose" })).toBeVisible();
		await waitFor(() => expect(rows().length).toBeGreaterThan(1));
	},
};

export const TabletSinglePane: Story = {
	args: { url: inbox },
	globals: { viewport: { value: "tablet", isRotated: false } },
	play: async () => {
		await expect(await page().findByText("Q3 planning")).toBeVisible();
		await expect(page().queryByRole("button", { name: "Compose" })).toBeNull();
		await expect(
			page().getByRole("button", { name: "Compose new message" }),
		).toBeVisible();
		await expect(page().getByRole("button", { name: "Search" })).toBeVisible();
		await expect(page().getByRole("button", { name: "Menu" })).toBeVisible();
	},
};

export const Phone: Story = {
	args: { url: inbox },
	globals: phone,
	play: async () => {
		await expect(await page().findByText("Q3 planning")).toBeVisible();
		await expect(
			page().getByRole("button", { name: "Compose new message" }),
		).toBeVisible();
		await expect(page().queryByText("Starred")).toBeNull();
	},
};

export const PhoneNavSlideOver: Story = {
	args: { url: inbox },
	globals: phone,
	play: async () => {
		await page().findByText("Q3 planning");
		await userEvent.click(page().getByRole("button", { name: "Menu" }));
		await expect(await page().findByText("Starred")).toBeVisible();
		await expect(page().getByText("Unified inbox")).toBeVisible();
	},
};

export const Loading: Story = {
	args: { url: "/mail/inbox" },
	parameters: {
		msw: { handlers: mailHandlers(world, { config: "holds" }) },
	},
	play: async () => {
		await waitFor(() =>
			expect(document.querySelector(".animate-pulse")).not.toBeNull(),
		);
		await expect(rows()).toHaveLength(0);
		await expect(
			await page().findByRole("button", { name: "Compose" }),
		).toBeVisible();
		await expect(
			page().getByRole("navigation", { name: "Apps" }),
		).toBeVisible();
	},
};
