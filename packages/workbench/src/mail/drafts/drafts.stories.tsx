import type { Meta, StoryObj } from "@storybook/react-vite";
import { delay, HttpResponse, http } from "msw";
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
	mailboxIdFor,
	mailWorld,
	outboxMessage,
	PERSONAL,
} from "@/mocks/story-frame/mail-world";
import { longPress } from "@/mocks/story-frame/touch";

const world = mailWorld();
const draftsMailboxId = mailboxIdFor(PERSONAL, "Drafts");

const meta = {
	title: "Mail/Drafts",
	component: AppStory,
	args: { url: `/mail/${draftsMailboxId}` },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const Segmented: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Not yet sent (Remit)")).toBeVisible();
		await expect(await canvas.findByText("On the server")).toBeVisible();
		await expect(canvas.getByText("Re: Q3 planning")).toBeVisible();
		await expect(canvas.getByText("Re: Conference talk outline")).toBeVisible();
	},
};

const threeDrafts = {
	...world,
	outbox: ["First", "Second", "Third"].map((subject, index) =>
		outboxMessage({
			id: subject,
			accountId: PERSONAL,
			to: "team@example.com",
			subject,
			body: "",
			status: "draft",
			ago: index,
		}),
	),
};

/** The second click of a double press lands on the draft that moved up, and leaves it. */
export const DeleteDoublePress: Story = {
	name: "Delete, double press",
	tags: ["!dev"],
	parameters: { msw: { handlers: mailHandlers(threeDrafts) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const deleteButton = (subject: string) =>
			within(
				canvas.getByRole("button", { name: new RegExp(subject) }),
			).getByTitle("Delete draft");
		const gone = (subject: string) =>
			waitFor(() => expect(canvas.queryByText(subject)).toBeNull());

		await canvas.findByText("First");
		await fireEvent.click(deleteButton("First"), { detail: 1 });
		await gone("First");
		await fireEvent.click(deleteButton("Second"), { detail: 2 });

		deleteButton("Third").focus();
		await userEvent.keyboard("{Enter}");
		await gone("Third");
		await expect(canvas.getByText("Second")).toBeVisible();

		await fireEvent.click(deleteButton("Second"), { detail: 1 });
		await gone("Second");
	},
};

const phone = { viewport: { value: "mobile", isRotated: false } };

/** With no field to go to yet, the focus stays off Send: a space would press it. */
export const PhoneLoadingDraft: Story = {
	name: "Phone, a draft that is loading",
	tags: ["!dev"],
	args: { url: `/mail/${draftsMailboxId}/compose/out-draft-q3` },
	globals: phone,
	parameters: {
		msw: {
			handlers: [
				http.get("*/outbox/:outboxMessageId", async () => {
					await delay(1000);
				}),
				...mailHandlers(world),
			],
		},
	},
	play: async () => {
		const page = within(document.body);
		const subject = await page.findByPlaceholderText("Subject");
		await waitFor(() =>
			expect(page.getByRole("dialog")).toContainElement(
				document.activeElement as HTMLElement,
			),
		);
		await expect(page.getByTestId("compose-send")).not.toHaveFocus();
		subject.focus();
		await expect(subject).not.toHaveFocus();

		await waitFor(() => expect(subject).toHaveValue("Re: Q3 planning"), {
			timeout: 3000,
		});
		subject.focus();
		await expect(subject).toHaveFocus();
	},
};

const goneDraft = (
	id: string,
	{ to, draftSave }: { to?: string; draftSave?: "refused" } = {},
) => ({
	args: { url: `/mail/${draftsMailboxId}/compose/out-${id}` },
	parameters: {
		msw: {
			handlers: mailHandlers(
				{
					...world,
					outbox: [
						...world.outbox,
						{
							...outboxMessage({
								id,
								accountId: PERSONAL,
								to: to ?? "",
								subject: "Garden day",
								body: "Who brings the spades?",
								status: "draft",
								ago: 0,
							}),
							toAddresses: to ? [to] : [],
						},
					],
				},
				{ deletedElsewhere: true, draftSave },
			),
		},
	},
});

/** Somebody types in the draft and leaves it once it is gone, and its new row says this. */
const leaveGoneDraft = async (canvasElement: HTMLElement, says: RegExp) => {
	const page = within(document.body);
	const editor = await page.findByTestId("compose-body-plain");
	await waitFor(() => expect(editor).not.toHaveValue(""));
	await userEvent.type(editor, " I have two.");
	await page.findByTestId("compose-draft-gone");
	await userEvent.click(page.getByRole("button", { name: "Close" }));
	const row = await within(canvasElement).findByRole("button", { name: says });
	await expect(row).toHaveTextContent("Garden day");
};

/** A draft needs no To address, so the text is a new draft at once. */
export const SavedWithoutTo: Story = {
	...goneDraft("garden-saved"),
	play: ({ canvasElement }) =>
		leaveGoneDraft(canvasElement, /\(No recipients\)/),
};

/** The same text would get the same answer, so the row says why and what to do. */
export const RefusedByRemit: Story = {
	...goneDraft("refused", { to: "ada@acme.example", draftSave: "refused" }),
	play: ({ canvasElement }) =>
		leaveGoneDraft(canvasElement, /Open it to change or discard it\./),
};

export const PhoneRefusedByRemit: Story = {
	...RefusedByRemit,
	...goneDraft("refused-phone", {
		to: "ada@acme.example",
		draftSave: "refused",
	}),
	name: "Phone, refused by remit",
	globals: phone,
};

const tablet = { viewport: { value: "tablet", isRotated: false } };
const desktop = { viewport: { value: "desktop", isRotated: false } };

/** Types a search in the field above the list, which a phone opens with Search. */
const searchDrafts = async (query: string) => {
	const page = within(document.body);
	await page.findByText("Re: Conference talk outline");
	await page.findByText("Re: Q3 planning");
	if (!page.queryByLabelText("Search mail")) {
		await userEvent.click(page.getByRole("button", { name: "Search" }));
		await expect(page.getByLabelText("Search mail")).toHaveFocus();
		await expect(page.getByText("Re: Q3 planning")).toBeVisible();
	}
	await userEvent.type(page.getByLabelText("Search mail"), query);
	return page;
};

/** One draft was written in remit, the other is on the server. The inbox has a match too. */
export const SearchMatches: Story = {
	name: "Search, matches",
	globals: desktop,
	parameters: {
		msw: {
			handlers: mailHandlers({
				...world,
				outbox: [
					...world.outbox,
					outboxMessage({
						id: "talk",
						accountId: PERSONAL,
						to: "team@example.com",
						subject: "Slides",
						body: "My talk is on Friday.",
						status: "draft",
						ago: 0,
					}),
				],
			}),
		},
	},
	play: async () => {
		const page = await searchDrafts("talk");
		await expect(
			await page.findByText("Re: Conference talk outline"),
		).toBeVisible();
		await expect(page.getByText("Slides")).toBeVisible();
		await expect(page.queryByText(/Q3 planning/)).toBeNull();
		await expect(page.queryByText("(No subject)")).toBeNull();
	},
};

export const PhoneSearchMatches: Story = {
	...SearchMatches,
	name: "Phone, search, matches",
	globals: phone,
};

export const TabletSearchMatches: Story = {
	...SearchMatches,
	name: "Tablet, search, matches",
	tags: ["!dev"],
	globals: tablet,
};

export const SearchNothingFound: Story = {
	name: "Search, nothing found",
	globals: desktop,
	play: async () => {
		const page = await searchDrafts("zq");
		await expect(
			await page.findByText("No drafts match your search"),
		).toBeVisible();
		await expect(page.queryByText("Re: Q3 planning")).toBeNull();
		await expect(page.queryByText("Not yet sent (Remit)")).toBeNull();
	},
};

export const PhoneSearchNothingFound: Story = {
	...SearchNothingFound,
	name: "Phone, search, nothing found",
	globals: phone,
};

const searchAnswered = fn();

/** The draft that was found opens, and Close leads back to the search. */
export const PhoneSearchOpensADraft: Story = {
	name: "Phone, search opens a draft",
	tags: ["!dev"],
	globals: phone,
	parameters: {
		msw: {
			handlers: [
				http.get("/api/mailboxes/:mailboxId/threads/search", async () => {
					await delay(500);
					searchAnswered();
				}),
				...mailHandlers(world),
			],
		},
	},
	play: async () => {
		const page = await searchDrafts("q3");
		// The server's drafts go at the first letter, but the list is drawn anew
		// when the search is sent, and a row found before that leaves the page.
		await waitFor(() =>
			expect(page.queryByLabelText("Loading messages")).toBeNull(),
		);
		await expect(searchAnswered).toHaveBeenCalled();
		await expect(page.queryByText("Re: Conference talk outline")).toBeNull();
		await userEvent.click(page.getByRole("button", { name: /Q3 planning/ }));
		await userEvent.click(await page.findByRole("button", { name: "Close" }));
		await expect(await page.findByText("Re: Q3 planning")).toBeVisible();
		await expect(page.getByLabelText("Search mail")).toHaveValue("q3");
		await userEvent.click(page.getByRole("button", { name: "Close search" }));
		await expect(
			await page.findByText("Re: Conference talk outline"),
		).toBeVisible();
	},
};

/** The server didn't answer, so nobody knows whether one of its drafts matches. */
export const SearchFailed: Story = {
	name: "Search, failed",
	tags: ["!dev"],
	globals: desktop,
	parameters: {
		msw: {
			handlers: [
				http.get("/api/mailboxes/:mailboxId/threads/search", () =>
					HttpResponse.json({ message: "Down" }, { status: 500 }),
				),
				...mailHandlers(world),
			],
		},
	},
	play: async () => {
		const page = await searchDrafts("zq");
		await expect(await page.findByText("Couldn't load messages")).toBeVisible();
		await expect(page.queryByText("No drafts match your search")).toBeNull();
	},
};

export const Phone: Story = {
	globals: phone,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Not yet sent (Remit)")).toBeVisible();
	},
};

/** The drafts written in remit don't wait for the ones on the server. */
export const PhoneServerDraftsOnTheirWay: Story = {
	name: "Phone, server drafts on their way",
	globals: phone,
	parameters: {
		msw: {
			handlers: [
				http.get("/api/mailboxes/:mailboxId/threads", () => delay("infinite")),
				...mailHandlers(world),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Re: Q3 planning")).toBeVisible();
		await expect(canvas.getByLabelText("Loading messages")).toBeVisible();
	},
};

/** Neither kind of drafts came, so nobody knows whether there are any. */
export const PhoneFailed: Story = {
	name: "Phone, failed",
	globals: phone,
	parameters: {
		msw: {
			handlers: [
				...["/api/outbox", "/api/mailboxes/:mailboxId/threads"].map((path) =>
					http.get(path, () =>
						HttpResponse.json({ message: "Down" }, { status: 500 }),
					),
				),
				...mailHandlers(world),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Couldn't load messages"),
		).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Retry" })).toBeVisible();
		await expect(canvas.queryByText("No drafts")).toBeNull();
	},
};

/** A finger held on a draft does nothing. A tap still opens it. */
export const PhoneHeld: Story = {
	name: "Phone held",
	tags: ["!dev"],
	globals: phone,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const rows = [/Q3 planning/, /Conference talk outline/];
		await canvas.findByRole("button", { name: rows[0] });
		const list = canvasElement.innerHTML;
		for (const name of rows) {
			const row = canvas.getByRole("button", { name });
			await longPress(row);
			await expect(canvasElement.innerHTML).toBe(list);
			const menu = new MouseEvent("contextmenu", {
				bubbles: true,
				cancelable: true,
			});
			row.dispatchEvent(menu);
			await expect(menu.defaultPrevented).toBe(true);
		}
		await userEvent.click(canvas.getByRole("button", { name: rows[0] }));
		await waitFor(() => expect(canvas.queryByText("On the server")).toBeNull());
	},
};

const emptyWorld = {
	...world,
	threads: world.threads.filter((row) => row.mailboxId !== draftsMailboxId),
	outbox: world.outbox.filter((message) => message.status !== "draft"),
};

export const Empty: Story = {
	parameters: { msw: { handlers: mailHandlers(emptyWorld) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("No drafts")).toBeVisible();
	},
};

/** The message sits where an empty Sent has it, without a second line. */
export const PhoneEmpty: Story = {
	...Empty,
	name: "Phone empty",
	globals: phone,
	play: async ({ canvasElement }) => {
		const page = within(document.body);
		const top = async (text: string) =>
			(await within(canvasElement).findByText(text)).getBoundingClientRect()
				.top;
		const drafts = await top("No drafts");
		await expect(page.queryByText(/start composing/)).toBeNull();

		await userEvent.click(page.getByRole("button", { name: "Mail" }));
		await userEvent.click(await page.findByText("Sent"));
		await expect(await top("No messages in Sent")).toBe(drafts);

		await userEvent.click(page.getByRole("button", { name: "Mail" }));
		await userEvent.click(await page.findByText("Drafts"));
		await expect(await top("No drafts")).toBe(drafts);
	},
};

export const TabletEmpty: Story = {
	...PhoneEmpty,
	name: "Tablet empty",
	tags: ["!dev"],
	globals: tablet,
};
