import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	fullNav,
	mailboxIdFor,
	mailWorld,
	newsletterBacklog,
	WORK,
} from "../../mocks/story-frame/mail-world";
import { notSent } from "../../mocks/story-frame/outbox-mails";

const world = mailWorld();
const fullWorld = mailWorld({
	...fullNav(),
	threads: [
		...world.threads,
		...newsletterBacklog(14).map((row) => ({
			...row,
			mailboxId: mailboxIdFor(WORK, "Inbox"),
		})),
	],
});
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
		await userEvent.click(
			within(await details()).getByRole("button", { name: "Close" }),
		);
		await expect(await conversation()).toBeVisible();
		await expect(page().queryByRole("dialog")).toBeNull();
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
		await expect(
			page().getByRole("button", { name: "New message" }),
		).toBeVisible();
		await userEvent.click(page().getByRole("button", { name: "Search" }));
		await expect(page().getByLabelText("Search mail")).toBeVisible();
		await userEvent.click(page().getByRole("button", { name: "Close search" }));
		await userEvent.click(page().getByRole("button", { name: "Mail" }));
		await expect(await folders()).toBeVisible();
	},
};

const folders = () => page().findByRole("dialog", { name: "Folders" });

const foldersGone = () =>
	waitFor(() => expect(page().queryByRole("dialog")).toBeNull());

const scrollerOf = (row: HTMLElement): HTMLElement => {
	let scroller: HTMLElement | null = row;
	while (scroller && getComputedStyle(scroller).overflowY !== "auto")
		scroller = scroller.parentElement;
	if (!scroller) throw new Error("the row is not inside a scroller");
	return scroller;
};

/** The last row clears the bar that floats over the list. */
export const Phone: Story = {
	args: { url: inbox },
	globals: phone,
	parameters: { msw: { handlers: mailHandlers(fullWorld) } },
	play: async () => {
		await expect(await page().findByText("Q3 planning")).toBeVisible();
		await expect(page().queryByText("Starred")).toBeNull();
		const bar = page().getByRole("navigation", { name: "Main" });
		await expect(
			within(bar)
				.getAllByRole("button")
				.map((button) => button.textContent),
		).toEqual(["Mail", "Calendar", "Search", "New message"]);
		await expect(page().queryByRole("button", { name: "Menu" })).toBeNull();

		const list = scrollerOf(page().getByText("Q3 planning"));
		list.scrollTop = list.scrollHeight;
		const last = await page().findByText(/^Issue 14:/);
		list.scrollTop = list.scrollHeight;
		await expect(last.getBoundingClientRect().bottom).toBeLessThan(
			bar.getBoundingClientRect().top,
		);
	},
};

/** Two accounts of 25 folders each and 13 labels, from the top of the list. */
export const PhoneFolders: Story = {
	args: { url: "/mail/inbox#nav" },
	globals: phone,
	parameters: { msw: { handlers: mailHandlers(fullWorld) } },
	beforeEach: () => localStorage.setItem("remit:last-account", WORK),
	play: async () => {
		const drawer = within(await folders());
		await expect(
			await drawer.findByRole("button", { name: "alice.tan@acme.example" }),
		).toHaveAttribute("aria-expanded", "true");
		await expect(
			drawer.getByRole("button", { name: "alice@example.com" }),
		).toHaveAttribute("aria-expanded", "false");
	},
};

export const PhoneFoldersNarrow: Story = {
	...PhoneFolders,
	globals: { viewport: { value: "mobileNarrow", isRotated: false } },
};

export const PhoneOpensAFolder: Story = {
	tags: ["!dev"],
	args: { url: inbox },
	globals: phone,
	parameters: { msw: { handlers: mailHandlers(fullWorld) } },
	play: async () => {
		await page().findByText("Q3 planning");
		const mail = page().getByRole("button", { name: "Mail" });
		await userEvent.click(mail);
		const travel = await within(await folders()).findByRole("link", {
			name: "Travel",
		});
		scrollerOf(travel).scrollTop = 10_000;
		await userEvent.click(travel);
		await foldersGone();
		await expect(
			await page().findByRole("heading", { level: 1, name: "Travel" }),
		).toBeVisible();
		await expect(localStorage.getItem("remit:last-account")).toBe(WORK);

		await userEvent.click(mail);
		const again = await within(await folders()).findByRole("link", {
			name: "Travel",
		});
		await expect(again).toHaveAttribute("aria-current", "page");
		await expect(scrollerOf(again).scrollTop).toBe(0);
		await userEvent.keyboard("{Escape}");
		await foldersGone();
		await waitFor(() => expect(mail).toHaveFocus());
	},
};

/** Picking the list that is already open puts its search away. */
export const PhoneLeavesSearchByTheDrawer: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox" },
	globals: phone,
	play: async () => {
		await page().findByText("Q3 planning");
		const search = page().getByRole("button", { name: "Search" });
		await userEvent.click(search);
		await expect(search).toHaveAttribute("aria-current", "page");
		await userEvent.type(page().getByLabelText("Search mail"), "invoice");
		await userEvent.click(page().getByRole("button", { name: "Mail" }));
		await userEvent.click(
			await within(await folders()).findByRole("link", {
				name: /^Unified inbox/,
			}),
		);
		await foldersGone();
		await expect(await page().findByText("Q3 planning")).toBeVisible();
		await expect(page().queryByLabelText("Search mail")).toBeNull();
	},
};

/** The outbox has no search of its own, so Search looks through all mail. */
export const PhoneSearchFromTheOutbox: Story = {
	tags: ["!dev"],
	args: { url: "/mail/outbox" },
	globals: phone,
	parameters: {
		msw: { handlers: mailHandlers(mailWorld({ outbox: [notSent] })) },
	},
	play: async () => {
		await page().findByRole("heading", { level: 1, name: "Outbox" });
		await userEvent.click(page().getByRole("button", { name: "Search" }));
		await waitFor(() =>
			expect(page().getByLabelText("Search mail")).toHaveFocus(),
		);
		await userEvent.keyboard("planning");
		await expect(await page().findByText(/Q3/)).toBeVisible();
	},
};

/** An open outbox message has the bar and its own Back. */
export const PhoneOutboxMessage: Story = {
	args: { url: `/mail/outbox/draft/${notSent.outboxMessageId}` },
	globals: phone,
	parameters: {
		msw: { handlers: mailHandlers(mailWorld({ outbox: [notSent] })) },
	},
	play: async () => {
		await expect(
			await page().findByRole("button", { name: "Back" }),
		).toBeVisible();
		await expect(
			page().getByRole("navigation", { name: "Main" }),
		).toBeVisible();
	},
};

/** The outbox keeps the bar when the message at its address is gone. */
export const PhoneOutboxMessageGone: Story = {
	tags: ["!dev"],
	args: { url: "/mail/outbox/draft/sent-already" },
	globals: phone,
	parameters: {
		msw: { handlers: mailHandlers(mailWorld({ outbox: [notSent] })) },
	},
	play: async () => {
		await expect(
			await page().findByRole("navigation", { name: "Main" }),
		).toBeVisible();
		await expect(
			await page().findByRole("heading", { level: 1, name: "Outbox" }),
		).toBeVisible();
	},
};

export const PhoneFoldersFailed: Story = {
	args: { url: "/mail/inbox#nav" },
	globals: phone,
	parameters: {
		msw: {
			handlers: [
				http.get("/api/config", () => HttpResponse.error()),
				...mailHandlers(world),
			],
		},
	},
	play: async () => {
		await expect(
			await within(await folders()).findByRole(
				"button",
				{ name: /Retry|Try again/ },
				{ timeout: 10_000 },
			),
		).toBeVisible();
	},
};

/** The keyboard's cursor stays above the bar as it goes down the list. */
export const PhoneKeyboardClearsTheBar: Story = {
	tags: ["!dev"],
	args: { url: inbox },
	globals: phone,
	parameters: { msw: { handlers: mailHandlers(fullWorld) } },
	play: async () => {
		const first = await page().findByText("Q3 planning");
		await expect(first).toBeVisible();
		const bar = page().getByRole("navigation", { name: "Main" });
		// Enough rows to reach the bar, and not the end of the list.
		for (let step = 0; step < 10; step++) await userEvent.keyboard("j");
		await waitFor(() => {
			const row = document.activeElement as HTMLElement;
			expect(row).toHaveAttribute("data-message-id", "msg-digest-5");
			expect(row.getBoundingClientRect().bottom).toBeLessThanOrEqual(
				bar.getBoundingClientRect().top,
			);
		});
	},
};

/** An open email has the screen to itself. */
export const PhoneEmailHidesTheBar: Story = {
	tags: ["!dev"],
	args: { url: openInInbox },
	globals: phone,
	play: async () => {
		await expect(
			await page().findByText("Q3 planning", {}, { timeout: 5000 }),
		).toBeVisible();
		await expect(page().queryByRole("navigation", { name: "Main" })).toBeNull();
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
