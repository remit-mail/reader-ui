import type { Meta, StoryObj } from "@storybook/react-vite";
import { http } from "msw";
import {
	expect,
	fireEvent,
	fn,
	userEvent,
	waitFor,
	within,
} from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import {
	HOUR,
	mailboxIdFor,
	mailWorld,
	PERSONAL,
	threadRow,
	WORK,
} from "@/mocks/story-frame/mail-world";

const base = mailWorld();
const world = {
	...base,
	threads: [
		...base.threads,
		threadRow({
			id: "spam-invoice",
			accountId: PERSONAL,
			role: "Junk",
			fromName: "Accounts Dept",
			fromEmail: "billing@lottery.example",
			subject: "Overdue invoice, act now",
			snippet: "Pay within 24 hours to avoid suspension.",
			category: "marketing",
			ago: 3 * HOUR,
		}),
		threadRow({
			id: "spam-invoice-2",
			accountId: PERSONAL,
			role: "Junk",
			fromName: "Prize Desk",
			fromEmail: "claims@lottery.example",
			subject: "Invoice for your prize",
			snippet: "Claim your prize by settling the attached invoice.",
			category: "marketing",
			ago: 4 * HOUR,
		}),
	],
};
const inbox = mailboxIdFor(WORK, "Inbox");
const junk = mailboxIdFor(PERSONAL, "Junk");
const phone = { viewport: { value: "mobile", isRotated: false } };
const tablet = { viewport: { value: "tablet", isRotated: false } };
const widePhone = { viewport: { value: "mobileShort", isRotated: false } };

const meta = {
	title: "Mail/Search",
	component: AppStory,
	args: { url: "/mail/inbox?q=invoice" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

const shown = async (text: string): Promise<HTMLElement> => {
	const [match] = await page().findAllByText(
		(_, element) =>
			element?.textContent === text &&
			![...element.children].some((child) => child.textContent === text),
	);
	if (!match) throw new Error(`"${text}" is not on screen`);
	return match;
};

const skeletonRows = (): number =>
	document.querySelectorAll(".animate-pulse").length;

const openSearch = async () => {
	await page().findByText("Q3 planning");
	await userEvent.click(page().getByRole("button", { name: "Search" }));
};

const recentSearches = {
	beforeEach: () => {
		localStorage.setItem(
			"remit.recentSearches",
			JSON.stringify(["invoice", "from:ada"]),
		);
		return () => localStorage.removeItem("remit.recentSearches");
	},
};

export const Global: Story = {
	play: async () => {
		await expect(await shown("Invoice #1042")).toBeVisible();
		await expect(page().queryByText("Overdue invoice, act now")).toBeNull();
		const offer = await page().findByRole("button", { name: "Go to Spam" });
		await waitFor(() =>
			expect(offer.parentElement).toHaveTextContent("2 results from Spam"),
		);
		await expect(page().queryByText("Q3 planning")).toBeNull();
	},
};

export const GoToSpam: Story = {
	tags: ["!dev"],
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: "Go to Spam" }),
		);
		await expect(
			await page().findByText("Overdue invoice, act now"),
		).toBeVisible();
		await expect(page().getByText("Invoice for your prize")).toBeVisible();
		await expect(page().queryByText("Invoice #1042")).toBeNull();
	},
};

export const ScopedToSpam: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${junk}?q=invoice` },
	play: async () => {
		await expect(
			await page().findByText("Overdue invoice, act now"),
		).toBeVisible();
		await expect(
			page().queryByRole("button", { name: "Go to Spam" }),
		).toBeNull();
	},
};

export const ScopedToFolder: Story = {
	args: { url: `/mail/${inbox}?q=invoice` },
	play: async () => {
		await expect(await shown("Invoice #1042")).toBeVisible();
		await expect(page().queryByText("Q3 planning")).toBeNull();
		await expect(page().queryByText("Overdue invoice, act now")).toBeNull();
		await expect(
			page().getByRole("button", { name: "Make this a filter" }),
		).toBeVisible();
	},
};

export const UnsearchedFolder: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${inbox}` },
	play: async () => {
		await expect(await page().findByText("Q3 planning")).toBeVisible();
		await expect(page().getByLabelText("Expand filters")).toBeVisible();
		await expect(
			page().queryByRole("button", { name: "Make this a filter" }),
		).toBeNull();
	},
};

export const NothingToConvert: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${inbox}?q=has:attachment` },
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: "Make this a filter" }),
		);
		await expect(
			await page().findByText(/isn't a filter condition/, { selector: "p" }),
		).toBeVisible();
	},
};

export const Loading: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox" },
	parameters: {
		msw: { handlers: mailHandlers(world, { search: "holds" }) },
	},
	play: async () => {
		await page().findByText("Q3 planning");
		await userEvent.type(page().getByLabelText("Search mail"), "invoice");
		await waitFor(() => expect(skeletonRows()).toBeGreaterThan(0));
		await expect(page().queryByText("Invoice #1042")).toBeNull();
	},
};

const askedForRows = fn();
// Answers nothing, so the handler that holds the search does.
const noteRowsRequest = ({ request }: { request: Request }) => {
	const { searchParams } = new URL(request.url);
	if (searchParams.has("query") && searchParams.get("results") !== "false")
		askedForRows(searchParams.get("query"));
};
const heldSearch = {
	beforeEach: () => {
		askedForRows.mockClear();
	},
	parameters: {
		msw: {
			handlers: [
				http.get("*/mailboxes/:mailboxId/threads/search", noteRowsRequest),
				http.get("*/threads", noteRowsRequest),
				...mailHandlers(world, { search: "holds" }),
			],
		},
	},
};

/** Mail that no search has looked through is never shown as a match. */
export const PhoneLoading: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${inbox}` },
	globals: phone,
	...heldSearch,
	play: async () => {
		await openSearch();
		await userEvent.keyboard("invoice");
		await expect(page().queryByText("Top matches")).toBeNull();
		await expect(skeletonRows()).toBeGreaterThan(0);

		await waitFor(() => expect(askedForRows).toHaveBeenCalledWith("invoice"));
		await expect(page().queryByText("Top matches")).toBeNull();
		await expect(skeletonRows()).toBeGreaterThan(0);
	},
};

const expectNothingToTick = async () => {
	await expect(
		await page().findByRole("status", { name: "Loading messages" }),
	).toBeVisible();
	await expect(
		page().getByRole("checkbox", { name: "Select all" }),
	).toHaveAttribute("aria-disabled", "true");
};

/** "Select all" keeps its place while the search runs, so the field does too. */
export const TabletLoading: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${inbox}` },
	globals: tablet,
	...heldSearch,
	play: async () => {
		await openSearch();
		const field = page().getByLabelText("Search mail");
		const { left } = field.getBoundingClientRect();
		// A letter that opens no suggestions, which would hide the list.
		await userEvent.type(field, "q");
		await expectNothingToTick();
		await expect(field.getBoundingClientRect().left).toBe(left);

		await userEvent.type(field, "uarter");
		await waitFor(() => expect(askedForRows).toHaveBeenCalledWith("quarter"));
		await expectNothingToTick();
		await expect(field.getBoundingClientRect().left).toBe(left);
	},
};

export const TabletInboxLoading: Story = {
	...TabletLoading,
	args: { url: "/mail/inbox" },
};

/** Nor does the field move when the answer is that nothing matches. */
export const TabletNoMatches: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${inbox}` },
	globals: tablet,
	play: async () => {
		await openSearch();
		const field = page().getByLabelText("Search mail");
		const { left } = field.getBoundingClientRect();
		await userEvent.type(field, "hedgehog");
		await page().findByText("No messages match your search");
		await expect(field.getBoundingClientRect().left).toBe(left);
	},
};

export const NoMatches: Story = {
	args: { url: "/mail/inbox?q=hedgehog" },
	play: async () => {
		await expect(
			await page().findByText("No messages match your search"),
		).toBeVisible();
	},
};

export const SuggestingTokens: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${inbox}` },
	globals: { viewport: { value: "tablet", isRotated: false } },
	play: async () => {
		await page().findByText("Q3 planning");
		await userEvent.click(page().getByRole("button", { name: "Search" }));
		await userEvent.type(page().getByLabelText("Search mail"), "is:u");
		const suggestions = await page().findByRole("listbox", {
			name: "Search suggestions",
		});
		// The list fades in from nothing.
		await waitFor(() =>
			expect(
				within(suggestions).getByRole("option", { name: "Unread" }),
			).toBeVisible(),
		);
	},
};

export const PhoneTakeover: Story = {
	args: { url: `/mail/${inbox}` },
	globals: phone,
	play: async () => {
		await openSearch();
		await expect(page().getByLabelText("Search mail")).toHaveFocus();
		await userEvent.keyboard("invoice");
		await expect(await shown("Invoice #1042")).toBeVisible();
		await expect(
			page().getByRole("button", { name: "Clear and close search" }),
		).toBeVisible();
	},
};

export const PhoneWithFilterTokens: Story = {
	args: { url: "/mail/inbox" },
	globals: phone,
	play: async () => {
		await openSearch();
		await userEvent.type(
			page().getByLabelText("Search mail"),
			"from:billing invoice",
		);
		await expect(await shown("Invoice #1042")).toBeVisible();
		await expect(
			await page().findByRole("button", { name: /^Remove filter: .*billing/ }),
		).toBeVisible();
	},
};

export const PhoneInboxTakeover: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox" },
	globals: widePhone,
	play: async () => {
		await openSearch();
		await userEvent.type(page().getByLabelText("Search mail"), "invoice");
		await expect(await shown("Invoice #1042")).toBeVisible();
		await expect(
			page().getByRole("button", { name: "Clear and close search" }),
		).toBeVisible();
	},
};

export const PhoneNamingSpam: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox" },
	globals: widePhone,
	play: async () => {
		await openSearch();
		await userEvent.click(page().getByLabelText("Search mail"));
		await userEvent.paste("invoice in:junk");
		await expect(await shown("Overdue invoice, act now")).toBeVisible();
	},
};

export const PhoneFolderTakeover: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${inbox}` },
	globals: widePhone,
	play: async () => {
		await openSearch();
		await userEvent.type(page().getByLabelText("Search mail"), "invoice");
		await expect(await shown("Invoice #1042")).toBeVisible();
		await expect(page().queryByText("Top matches")).toBeNull();
		const offer = page().getByRole("button", { name: "Make this a filter" });
		await expect(
			(await shown("Invoice #1042")).compareDocumentPosition(offer),
		).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	},
};

export const PhoneSuggestingFolders: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox" },
	globals: widePhone,
	play: async () => {
		await openSearch();
		await userEvent.type(page().getByLabelText("Search mail"), "in:");
		const suggestions = await page().findByRole("listbox", {
			name: "Search suggestions",
		});
		// The list fades in from nothing.
		await waitFor(() =>
			expect(
				within(suggestions).getByRole("option", { name: /Archive/ }),
			).toBeVisible(),
		);
	},
};

export const PhoneRecentSearches: Story = {
	tags: ["!dev"],
	...recentSearches,
	args: { url: `/mail/${inbox}` },
	globals: phone,
	play: async () => {
		await openSearch();
		await expect(await page().findByText("from:ada")).toBeVisible();
		await userEvent.click(page().getByText("invoice"));
		await expect(page().getByLabelText("Search mail")).toHaveValue("invoice");
		await expect(await shown("Invoice #1042")).toBeVisible();
	},
};

/** Emptying the field above the list keeps the user in it, away from the list's shortcuts. */
const emptyTheField = async (keys = "{Backspace>7/}") => {
	const field = await page().findByLabelText("Search mail");
	await userEvent.click(field);
	await userEvent.keyboard(keys);
	await expect(field).toHaveValue("");
	await expect(await page().findByText("Q3 planning")).toBeVisible();
	await expect(field).toHaveFocus();
	return field;
};

export const PhoneEmptiesTheField: Story = {
	tags: ["!dev"],
	globals: phone,
	play: async () => {
		await shown("Invoice #1042");
		const field = await emptyTheField();
		await userEvent.keyboard("lunch");
		await expect(field).toHaveValue("lunch");
		await expect(
			page().queryByRole("dialog", { name: "New Message" }),
		).toBeNull();
		await userEvent.click(page().getByRole("button", { name: "Close search" }));
		await expect(await page().findByText("Q3 planning")).toBeVisible();
		await expect(page().queryByLabelText("Search mail")).toBeNull();
	},
};

export const PhoneEscapeEmptiesTheField: Story = {
	tags: ["!dev"],
	globals: phone,
	play: async () => {
		await shown("Invoice #1042");
		const field = await emptyTheField("{Escape}");
		await userEvent.keyboard("lunch");
		await expect(field).toHaveValue("lunch");
		await expect(
			page().queryByRole("dialog", { name: "New Message" }),
		).toBeNull();
	},
};

export const PhoneEmptiesTheFieldAfterAResult: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox" },
	globals: phone,
	play: async () => {
		await openSearch();
		await userEvent.type(page().getByLabelText("Search mail"), "invoice");
		await userEvent.click(await shown("Invoice #1042"));
		await userEvent.click(
			await page().findByRole("button", { name: "Back to messages" }),
		);
		const field = await emptyTheField();
		await userEvent.keyboard("lunch");
		await expect(field).toHaveValue("lunch");
		await expect(
			page().queryByRole("dialog", { name: "New Message" }),
		).toBeNull();
	},
};

export const PhoneOpensAnEmailFromTheEmptiedField: Story = {
	tags: ["!dev"],
	globals: phone,
	play: async () => {
		await shown("Invoice #1042");
		await emptyTheField();
		await userEvent.click(page().getByText("Q3 planning"));
		await userEvent.click(
			await page().findByRole("button", { name: "Back to messages" }),
		);
		await expect(await page().findByText("Q3 planning")).toBeVisible();
		await expect(page().queryByLabelText("Search mail")).toBeNull();
	},
};

/** Without a match the way out is at the top, above a phone's keyboard. */
const clearFilterAtTheTop = async () => {
	const clear = await page().findByRole("button", { name: "Clear filter" });
	await expect(clear.getBoundingClientRect().bottom).toBeLessThan(
		window.innerHeight / 2,
	);
	await expect(page().queryByText(/was checked/)).not.toBeVisible();
	return clear;
};

/** The words that were typed stay. */
export const PhoneClearsAFilterThatWasTyped: Story = {
	globals: phone,
	play: async () => {
		await shown("Invoice #1042");
		const field = page().getByLabelText("Search mail");
		await expect(getComputedStyle(field).fontSize).toBe("16px");
		await userEvent.type(field, " from:nobody");
		await userEvent.click(await clearFilterAtTheTop());
		await expect(await shown("Invoice #1042")).toBeVisible();
		await expect(page().getByLabelText("Search mail")).toHaveValue("invoice");
	},
};

export const PhoneLeavesASearchWithoutMatches: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox?q=from:nobody" },
	globals: phone,
	play: async () => {
		await userEvent.click(await clearFilterAtTheTop());
		await expect(await page().findByText("Q3 planning")).toBeVisible();
		await expect(page().queryByLabelText("Search mail")).toBeNull();
	},
};

/** What is typed after Search goes into the field, not to the list's shortcuts. */
export const TabletTypesRightAfterSearch: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${inbox}` },
	globals: tablet,
	play: async () => {
		await openSearch();
		await expect(page().getByLabelText("Search mail")).toHaveFocus();
		await userEvent.keyboard("john{Backspace}");
		await expect(page().getByLabelText("Search mail")).toHaveValue("joh");
		await expect(page().queryByText("Moved to Trash")).toBeNull();
	},
};

/** The field is there already, so Search only moves the cursor to its end. */
export const TabletTypesOnInAnOpenSearch: Story = {
	tags: ["!dev"],
	globals: tablet,
	play: async () => {
		await shown("Invoice #1042");
		const search = page().getByRole("button", { name: "Search" });
		await userEvent.click(search);
		await userEvent.keyboard("{Home}");
		await userEvent.click(search);
		await userEvent.keyboard(" 1042");
		await expect(page().getByLabelText("Search mail")).toHaveValue(
			"invoice 1042",
		);
		await userEvent.click(await shown("Invoice #1042"));
		await userEvent.click(
			await page().findByRole("button", { name: "Back to messages" }),
		);
		await expect(await page().findByLabelText("Search mail")).not.toHaveFocus();
	},
};

/** Leaving the field hands the keys to the list, which leaves Backspace to the browser. */
const typesOnAfter = (leaveTheField: () => Promise<void>): Story => ({
	tags: ["!dev"],
	play: async () => {
		await shown("Invoice #1042");
		await leaveTheField();
		await expect(page().getByLabelText("Search mail")).not.toHaveFocus();
		await userEvent.keyboard("j");
		const mail = document.activeElement ?? document.body;
		await expect(mail).toHaveAttribute("data-list-row");
		// False when a shortcut took the key, before any delete is on its way.
		await expect(await fireEvent.keyDown(mail, { key: "Backspace" })).toBe(
			true,
		);
	},
});

export const PhoneTypesOnAfterEnter: Story = {
	...typesOnAfter(async () => {
		await userEvent.click(page().getByLabelText("Search mail"));
		await userEvent.keyboard("{Enter}");
	}),
	globals: phone,
};

const pressEscapeTwice = async () => {
	await emptyTheField("{Escape}");
	await userEvent.keyboard("{Escape}");
};

export const PhoneTypesOnAfterASecondEscape: Story = {
	...typesOnAfter(pressEscapeTwice),
	globals: phone,
};

export const TabletTypesOnAfterASecondEscape: Story = {
	...typesOnAfter(pressEscapeTwice),
	globals: tablet,
};
