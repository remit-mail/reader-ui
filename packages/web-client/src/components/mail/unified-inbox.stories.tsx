import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	mailboxIdFor,
	mailWorld,
	newsletterBacklog,
	WORK,
} from "../../mocks/story-frame/mail-world";
import { longPress, swipe } from "../../mocks/story-frame/touch";

const world = mailWorld();

const phone = { viewport: { value: "mobile", isRotated: false } };
const routeLoad = { timeout: 5000 };

const meta = {
	title: "Playground/Shipped/Mail/Unified inbox",
	component: AppStory,
	args: { url: "/mail/inbox" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
	globals: { viewport: { value: "desktop", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

const rows = (): HTMLElement[] =>
	Array.from(document.querySelectorAll<HTMLElement>("[data-list-row]"));

const rowOf = async (subject: string): Promise<HTMLElement> => {
	const text = await page().findByText(subject, {}, routeLoad);
	const row = text.closest<HTMLElement>("[data-list-row]");
	if (!row) throw new Error(`"${subject}" is not in a list row`);
	return row;
};

/** Newest first over both accounts, each row naming the account it is from. */
export const Default: Story = {
	play: async () => {
		await expect(
			within(await rowOf("Q3 planning")).getByText("alice.tan"),
		).toBeVisible();
		await expect(
			within(await rowOf("Signed lease attached")).getByText("alice"),
		).toBeVisible();
		const listed = rows().map((row) => row.textContent ?? "");
		await expect(
			["Q3 planning", "Signed lease", "Dinner", "Invoice", "Your order"].map(
				(subject) => listed.findIndex((text) => text.includes(subject)),
			),
		).toEqual([0, 1, 2, 3, 4]);
	},
};

export const Phone: Story = {
	globals: phone,
	play: async () => {
		await expect(
			within(await rowOf("Q3 planning")).getByText("alice.tan"),
		).toBeVisible();
	},
};

export const FilteredToUnread: Story = {
	play: async () => {
		await rowOf("Dinner on Saturday?");
		await userEvent.click(page().getByLabelText("Expand filters"));
		await userEvent.click(
			within(await page().findByLabelText("Attributes")).getByRole("button", {
				name: "Unread",
			}),
		);
		await waitFor(() => expect(rows()).toHaveLength(6), routeLoad);
	},
};

export const Empty: Story = {
	parameters: {
		msw: { handlers: mailHandlers(mailWorld({ threads: [] })) },
	},
	play: async () => {
		await expect(
			await page().findByText("No messages in Unified inbox", {}, routeLoad),
		).toBeVisible();
	},
};

export const FirstSync: Story = {
	parameters: {
		msw: {
			handlers: [
				http.get("/api/accounts/:accountId/sync/status", ({ params }) =>
					HttpResponse.json({
						accountId: params.accountId,
						syncPhase: "syncing_inbox",
						mailboxes: [
							{
								mailboxId: mailboxIdFor(String(params.accountId), "Inbox"),
								fullPath: "INBOX",
								phase: "syncing",
								messagesTotal: 2105,
								messagesSynced: 406,
							},
						],
					}),
				),
				...mailHandlers(mailWorld({ threads: [] })),
			],
		},
	},
	play: async () => {
		await expect(
			await page().findByText("Still syncing your mail", {}, routeLoad),
		).toBeVisible();
		await expect(
			page().getByText(/^812 of 4,210 messages downloaded/),
		).toBeVisible();
	},
};

export const LoadMore: Story = {
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({ threads: [...world.threads, ...newsletterBacklog(14)] }),
				{ pageSize: 12 },
			),
		},
	},
	play: async () => {
		await rowOf("Q3 planning");
		await userEvent.click(page().getByRole("button", { name: "Load more" }));
		await rowOf("Issue 14: notes from the field");
	},
};

/** A star set in the list is the star the opened conversation shows. */
export const StarThenOpen: Story = {
	tags: ["!dev"],
	play: async () => {
		const row = await rowOf("Autumn sale starts now");
		row.focus();
		await waitFor(() => expect(row).toHaveAttribute("tabindex", "0"));
		await userEvent.keyboard("s");
		await waitFor(
			() => expect(row.querySelector(".lucide-star")).not.toBeNull(),
			routeLoad,
		);
		await userEvent.click(within(row).getByText("Autumn sale starts now"));
		await page().findByRole(
			"heading",
			{ level: 1, name: "Autumn sale starts now" },
			routeLoad,
		);
		await waitFor(
			() =>
				expect(page().getByRole("button", { name: "Star" })).toHaveAttribute(
					"aria-pressed",
					"true",
				),
			routeLoad,
		);
	},
};

/**
 * On a phone the list is unmounted while a conversation is open, and swiping
 * still follows its rows: unstarring the open one leaves nothing to swipe to.
 */
export const PhoneSwipesBetweenMessages: Story = {
	tags: ["!dev"],
	globals: phone,
	args: { url: "/mail/inbox?q=is%3Astarred" },
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					threads: world.threads
						.filter((row) =>
							["Q3 planning", "Autumn sale starts now"].includes(
								row.subject ?? "",
							),
						)
						.map((row) => ({ ...row, hasStars: true })),
				}),
			),
		},
	},
	play: async () => {
		const opened = (name: string) =>
			page().findByRole("heading", { name }, routeLoad);
		const star = () =>
			page().findByRole("button", { name: "Unstar" }, routeLoad);

		await userEvent.click(
			await page().findByText("Q3 planning", {}, routeLoad),
		);
		await opened("Q3 planning");
		swipe(await star(), -200);
		await opened("Autumn sale starts now");
		swipe(await star(), 200);
		await opened("Q3 planning");

		const starred = await star();
		await userEvent.click(starred);
		await page().findByRole("button", { name: "Star" }, routeLoad);
		swipe(starred, -200);
		await expect(await opened("Q3 planning")).toBeVisible();
	},
};

/** The same two actions stay on the open message, for whoever does not swipe. */
export const PhoneRowSwipe: Story = {
	globals: phone,
	args: { url: `/mail/${mailboxIdFor(WORK, "Inbox")}` },
	play: async () => {
		const action = (name: string) => page().queryByRole("button", { name });
		const row = await rowOf("Q3 planning");
		swipe(row, 120);
		await waitFor(() => expect(action("Mark read")).toBeVisible());
		swipe(row, -200);
		await waitFor(() => expect(action("Delete")).toBeVisible());

		// Selecting another row closes this one, and it stays closed afterwards.
		const [, select] = page().getAllByRole("button", {
			name: "Select message",
		});
		if (!select) throw new Error("No other row to select");
		await userEvent.click(select);
		await page().findByText("1 message selected", {}, routeLoad);
		await userEvent.click(page().getByLabelText("Cancel selection"));
		await waitFor(() =>
			expect(page().queryByText("1 message selected")).toBeNull(),
		);
		await expect(action("Delete")).toBeNull();

		swipe(await rowOf("Q3 planning"), -200);
		await userEvent.click(
			await page().findByRole("button", { name: "Delete" }),
		);
		await waitFor(() => expect(page().queryByText("Q3 planning")).toBeNull());
	},
};

export const ShiftArrowRange: Story = {
	tags: ["!dev"],
	play: async () => {
		await rowOf("Q3 planning");
		rows()[0]?.focus();
		await userEvent.keyboard("j");
		await userEvent.keyboard("{Shift>}{ArrowDown}{ArrowDown}{/Shift}");
		await expect(
			await page().findByText("2 messages selected", {}, routeLoad),
		).toBeVisible();
	},
};

export const OpenWithJ: Story = {
	tags: ["!dev"],
	play: async () => {
		await rowOf("Q3 planning");
		rows()[0]?.focus();
		await userEvent.keyboard("j");
		await expect(
			await page().findByRole(
				"heading",
				{ level: 1, name: "Signed lease attached" },
				routeLoad,
			),
		).toBeVisible();
	},
};

export const Selecting: Story = {
	play: async () => {
		await rowOf("Q3 planning");
		const [first, , third] = rows();
		for (const row of [first, third]) {
			if (!row) throw new Error("The list is too short to select from");
			await userEvent.click(within(row).getByLabelText("Select message"));
		}
		await expect(
			await page().findByText("2 messages selected", {}, routeLoad),
		).toBeVisible();
	},
};

export const SelectingOnThePhone: Story = {
	tags: ["!dev"],
	globals: phone,
	play: async () => {
		await longPress(await rowOf("Q3 planning"));
		await expect(
			await page().findByText("1 message selected", {}, routeLoad),
		).toBeVisible();
		await userEvent.click(await rowOf("Dinner on Saturday?"));
		await expect(
			await page().findByText("2 messages selected", {}, routeLoad),
		).toBeVisible();
	},
};

/** A tablet's keyboard keeps its modifiers, and a plain tap opens. */
export const SelectingWithAKeyOnThePhone: Story = {
	tags: ["!dev"],
	globals: phone,
	play: async () => {
		const user = userEvent.setup();
		await user.keyboard("{Meta>}");
		await user.click(await rowOf("Q3 planning"));
		await user.keyboard("{/Meta}");
		await expect(
			await page().findByText("1 message selected", {}, routeLoad),
		).toBeVisible();
		await user.click(page().getByLabelText("Cancel selection"));
		await user.click(await rowOf("Q3 planning"));
		await expect(
			await page().findByRole("heading", { name: "Q3 planning" }, routeLoad),
		).toBeVisible();
	},
};

/** A search from here reaches every folder, and a hit opens where it is. */
export const SearchHitOutsideTheInbox: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox?q=outline" },
	play: async () => {
		await userEvent.click(
			await page().findByText("Conference talk outline", {}, routeLoad),
		);
		await expect(
			await page().findByRole(
				"heading",
				{ level: 1, name: "Conference talk outline" },
				routeLoad,
			),
		).toBeVisible();
	},
};

/** Enter runs the words as typed, and only a tapped suggestion joins them. */
export const PhoneSearchRunsOnEnter: Story = {
	tags: ["!dev"],
	globals: phone,
	play: async () => {
		await rowOf("Q3 planning");
		await userEvent.click(page().getByRole("button", { name: "Search" }));
		const field = page().getByLabelText("Search mail");

		await userEvent.type(field, "planning cat");
		await userEvent.pointer({
			keys: "[TouchA]",
			target: await page().findByRole("option", { name: /^category:/ }),
		});
		await expect(field).toHaveValue("planning category:");
		await userEvent.keyboard("{Enter}");
		await expect(field).toHaveValue("planning category:");
		await expect(field).not.toHaveFocus();

		await userEvent.clear(field);
		await userEvent.type(field, "planning ");
		await waitFor(() => expect(page().queryByRole("listbox")).toBeNull());
		await userEvent.type(field, "f");
		// The list fades in.
		await waitFor(() => expect(page().getByRole("listbox")).toBeVisible());
		await userEvent.keyboard("{Backspace}{Enter}");
		await expect(field).toHaveValue("planning ");
		await expect(field).not.toHaveFocus();
		await waitFor(() => expect(page().queryByRole("listbox")).toBeNull());
		await expect(
			await page().findByText("Top matches", {}, routeLoad),
		).toBeVisible();
	},
};

/**
 * An address that carries a query opens the field in the list header, and Enter
 * means the same there. With one account, `account:` and its only value are both
 * a list of one, so a highlight that outlived the tap would sit on the value.
 */
export const PhoneSearchFromTheAddress: Story = {
	tags: ["!dev"],
	globals: phone,
	args: { url: "/mail/inbox?q=planning" },
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({ accounts: world.accounts.slice(0, 1) }),
			),
		},
	},
	play: async () => {
		await rowOf("Q3 planning");
		const field = page().getByLabelText("Search mail");

		await userEvent.type(field, " account");
		const option = await page().findByRole("option", { name: /^account:/ });
		await userEvent.keyboard("{ArrowDown}");
		await expect(option).toHaveAttribute("data-highlighted");
		await userEvent.pointer({ keys: "[TouchA]", target: option });
		await expect(field).toHaveValue("planning account:");
		await expect(page().getAllByRole("option")).toHaveLength(1);

		await userEvent.keyboard("{Enter}");
		await expect(field).toHaveValue("planning account:");
		await expect(field).not.toHaveFocus();
		await waitFor(() => expect(page().queryByRole("listbox")).toBeNull());
	},
};

export const PhoneSearchPastTheFirstPage: Story = {
	tags: ["!dev"],
	globals: phone,
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({ threads: [...world.threads, ...newsletterBacklog(14)] }),
				{ pageSize: 5 },
			),
		},
	},
	play: async () => {
		await rowOf("Q3 planning");
		await userEvent.click(page().getByRole("button", { name: "Search" }));
		await userEvent.click(page().getByLabelText("Search mail"));
		await userEvent.paste("field");
		await page().findByText(/^Issue 1:/, {}, routeLoad);
		await userEvent.click(
			await page().findByRole("button", { name: "Load more" }, routeLoad),
		);
		await userEvent.click(
			await page().findByRole("button", { name: "Show 4 more" }, routeLoad),
		);
		await expect(
			await page().findByText(/^Issue 10:/, {}, routeLoad),
		).toBeVisible();
	},
};
