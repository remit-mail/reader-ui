import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	mailboxIdFor,
	mailWorld,
	newsletterBacklog,
} from "../../mocks/story-frame/mail-world";
import { longPress } from "../../mocks/story-frame/touch";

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

/** The filter comes up from the bottom, over a list that stays where it was. */
export const PhoneFilter: Story = {
	globals: phone,
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({ threads: [...world.threads, ...newsletterBacklog(14)] }),
			),
		},
	},
	play: async () => {
		await rowOf("Q3 planning");
		await userEvent.click(page().getByRole("button", { name: "Filter" }));
		await expect(
			await page().findByRole("dialog", { name: "Filter" }),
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

/** "Dinner on Saturday?" is read, so the filter that is on hides it. */
export const SearchUnderAFilter: Story = {
	play: async (context) => {
		await FilteredToUnread.play?.(context);
		await userEvent.type(page().getByLabelText("Search mail"), "Dinner");
		await expect(
			await page().findByText(
				"No results for “Dinner” in unread mail",
				{},
				routeLoad,
			),
		).toBeVisible();
		await expect(
			page().getByText("Every message this search covers was checked."),
		).toBeVisible();
		await expect(
			page().getByRole("button", { name: "Clear filters" }),
		).toBeVisible();
	},
};

export const SearchWithTheFilterCleared: Story = {
	tags: ["!dev"],
	play: async (context) => {
		await SearchUnderAFilter.play?.(context);
		await userEvent.click(page().getByRole("button", { name: "Clear filter" }));
		await rowOf("Dinner on Saturday?");
		await expect(page().getByLabelText("Search mail")).toHaveValue("Dinner");
		await expect(
			page().queryByRole("button", { name: "Clear filters" }),
		).toBeNull();
	},
};

export const PhoneSearchUnderAFilter: Story = {
	globals: phone,
	play: async () => {
		await rowOf("Q3 planning");
		await userEvent.click(page().getByRole("button", { name: "Filter" }));
		await userEvent.click(
			await page().findByRole("button", { name: "Unread" }),
		);
		await userEvent.click(page().getByRole("button", { name: "Close" }));
		await waitFor(() => expect(page().queryByRole("dialog")).toBeNull());
		await userEvent.click(page().getByRole("button", { name: "Search" }));
		await userEvent.type(page().getByLabelText("Search mail"), "Dinner");
		await expect(
			await page().findByText(/^No matches for/, {}, routeLoad),
		).toBeVisible();
		await expect(
			page().getByRole("button", { name: /^Filter, on:\s*Unread$/ }),
		).toBeVisible();
	},
};

/** The drawer opens over a search too, and stays when its last filter goes. */
export const PhoneSearchWithTheFilterCleared: Story = {
	tags: ["!dev"],
	globals: phone,
	play: async (context) => {
		await PhoneSearchUnderAFilter.play?.(context);
		await userEvent.click(page().getByRole("button", { name: /^Filter, on:/ }));
		const drawer = await page().findByRole("dialog", { name: "Filter" });
		const unread = within(drawer).getByRole("button", { name: "Unread" });
		await userEvent.click(unread);
		await expect(unread).toHaveAttribute("aria-pressed", "false");
		await userEvent.click(unread);
		await userEvent.click(
			within(drawer).getByRole("button", { name: "Close" }),
		);
		await waitFor(() => expect(page().queryByRole("dialog")).toBeNull());

		await userEvent.click(
			await page().findByRole("button", { name: "Clear filter" }, routeLoad),
		);
		// The match itself is bold, in an element of its own.
		await expect(
			await page().findByText("on Saturday?", {}, routeLoad),
		).toBeVisible();
		await expect(page().getByLabelText("Search mail")).toHaveValue("Dinner");
		await expect(page().queryByRole("button", { name: /^Filter/ })).toBeNull();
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
	},
};

/** Without a long press: Select, then a tap on a row ticks it. */
export const SelectOnThePhone: Story = {
	globals: phone,
	play: async () => {
		const row = await rowOf("Q3 planning");
		await expect(
			page().queryByRole("button", { name: "Select message" }),
		).toBeNull();
		await userEvent.click(page().getByRole("button", { name: "Select" }));
		await expect(await page().findByText("Select messages")).toBeVisible();
		await expect(
			page().queryByRole("button", { name: /to Trash$/ }),
		).toBeNull();

		await userEvent.click(row);
		await expect(await page().findByText("1 message selected")).toBeVisible();
		await expect(
			page().getByRole("button", { name: "Move selected messages to Trash" }),
		).toBeVisible();

		await userEvent.click(row);
		await expect(await page().findByText("Select messages")).toBeVisible();
		await userEvent.click(
			page().getByRole("button", { name: "Cancel selection" }),
		);
		await expect(
			await page().findByRole("button", { name: "Select" }),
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
			await page().findByRole(
				"button",
				{ name: "Make this a filter" },
				routeLoad,
			),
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

const htmlMail = (name: string, lines: number) =>
	`<h1>${name}</h1>${"<p>Three long reads and a short one, all from this week.</p>".repeat(lines)}`;

const table = (width: number, content: string) =>
	`<table bgcolor="#f4f4f4"><tr><td style="min-width:${width}px;padding:24px">${content}</td></tr></table>`;

/**
 * Mail that fits, a long one, one too wide for the screen and a newsletter. The
 * published Storybook's browser suite swipes through them with a real finger.
 */
export const PhoneSwipesBetweenMails: Story = {
	globals: phone,
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					threads: newsletterBacklog(30),
					bodies: {
						"msg-digest-0": htmlMail("Mail that fits", 4),
						"msg-digest-1": htmlMail("Long mail", 120),
						"msg-digest-2": table(1400, htmlMail("Wide mail", 30)),
						"msg-digest-3": table(600, htmlMail("Newsletter", 12)),
					},
				}),
			),
		},
	},
};
