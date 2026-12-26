import type { Meta, StoryObj } from "@storybook/react-vite";
import { delay, http } from "msw";
import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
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
		await expect(canvas.getByText("On the server")).toBeVisible();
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

const goneDraft = (
	id: string,
	{ to, draftSave }: { to?: string; draftSave?: "refused" | "needsTo" } = {},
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

/** An older remit takes no draft without a To address, so the text of a draft that is gone waits. */
export const NotSavedYet: Story = {
	...goneDraft("garden", { draftSave: "needsTo" }),
	play: ({ canvasElement }) =>
		leaveGoneDraft(canvasElement, /Not saved yet\. Add a To address\./),
};

export const PhoneNotSavedYet: Story = {
	...NotSavedYet,
	...goneDraft("garden-phone", { draftSave: "needsTo" }),
	name: "Phone, not saved yet",
	globals: phone,
};

/** Remit takes it without a To address, so it is a draft at once. */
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
