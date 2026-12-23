import type { Meta, StoryObj } from "@storybook/react-vite";
import { applyRequestHandlers } from "msw-storybook-addon";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import {
	composeWorld,
	INBOX,
	LUNCH_SUBJECT,
	messageUrl,
} from "@/mocks/story-frame/compose-world";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";

const world = composeWorld();

const meta = {
	title: "Mail/Reading",
	component: AppStory,
	args: { url: "/mail/inbox" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

const rows = (): HTMLElement[] =>
	Array.from(document.querySelectorAll<HTMLElement>("[data-list-row]"));

const unsent = ["Design review notes", "Re: contract"];

const composeAndSearch = async () => {
	await userEvent.click(await page().findByRole("button", { name: "Compose" }));
	await expect(await page().findByLabelText("To:")).toBeVisible();
	const search = page().getByLabelText("Search mail");
	await userEvent.type(search, "invoice");
	await expect(search).toHaveFocus();
	await expect(page().getAllByLabelText("To:")).toHaveLength(1);
};

export const TrashMovesWithoutConfirming: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${INBOX}` },
	play: async () => {
		await page().findByText("Q3 planning");
		rows()[0]?.focus();
		await userEvent.keyboard("j");
		await userEvent.keyboard("k");
		await userEvent.keyboard("#");
		await expect(
			await page().findByRole("button", { name: "Undo" }),
		).toBeVisible();
		await expect(page().queryByRole("dialog")).toBeNull();
	},
};

export const ComposeOverTheInbox: Story = {
	tags: ["!dev"],
	play: async () => {
		await page().findByText("Q3 planning");
		await composeAndSearch();
	},
};

export const ComposeOverStarred: Story = {
	tags: ["!dev"],
	args: { url: "/mail/flagged" },
	play: async () => {
		await page().findByText("Invoice #1042");
		await composeAndSearch();
		await expect(await page().findByText("Invoice #1042")).toBeVisible();
	},
};

export const ComposeOverAFolder: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${INBOX}` },
	play: async () => {
		await page().findByText("Q3 planning");
		await userEvent.click(page().getByRole("button", { name: "Compose" }));
		await expect(await page().findByLabelText("To:")).toBeVisible();
		await expect(page().getByText("Q3 planning")).toBeVisible();
	},
};

export const ComposeOnThePhone: Story = {
	tags: ["!dev"],
	globals: { viewport: { value: "mobile", isRotated: false } },
	play: async () => {
		await page().findByText("Q3 planning");
		await userEvent.click(
			page().getByRole("button", { name: "Compose new message" }),
		);
		const sheet = await page().findByRole("dialog");
		await expect(within(sheet).getByLabelText("To:")).toBeVisible();
	},
};

export const UndoOnThePhone: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${INBOX}` },
	globals: { viewport: { value: "mobile", isRotated: false } },
	// Built for each play, because it remembers what the last one moved.
	beforeEach: () =>
		applyRequestHandlers(mailHandlers(world, { remembersMoves: true })),
	play: async () => {
		for (const subject of ["Q3 planning", LUNCH_SUBJECT]) {
			await userEvent.click(await page().findByText(subject));
			await userEvent.click(
				await page().findByRole("button", { name: "Trash" }),
			);
			// One line at a time: a second one fails this query.
			const undo = await page().findByRole("button", { name: "Undo" });
			const { bottom } = undo.getBoundingClientRect();
			const bar = page().getByRole("navigation", { name: "Apps" });
			await expect(bottom).toBeLessThanOrEqual(bar.getBoundingClientRect().top);
			await waitFor(() =>
				expect(page().getByText("Moved to Trash")).toBeVisible(),
			);
			await expect(
				page().queryByRole("button", { name: "Back to messages" }),
			).toBeNull();
		}
		await userEvent.click(page().getByRole("button", { name: "Undo" }));
		await waitFor(() =>
			expect(page().queryByText(/Undoing|Moved to Trash/)).toBeNull(),
		);
		await expect(await page().findByText(LUNCH_SUBJECT)).toBeVisible();
		await expect(page().queryByText("Q3 planning")).toBeNull();
	},
};

export const EditADraftFromTheOutbox: Story = {
	tags: ["!dev"],
	args: { url: "/mail/outbox" },
	play: async () => {
		await page().findByText("Design review notes");
		const edits = page().getAllByRole("button", { name: "Edit as draft" });
		const [first] = edits;
		if (!first) throw new Error("no outbox row offers Edit as draft");
		let row: HTMLElement = first;
		while (
			row.parentElement &&
			within(row.parentElement).queryAllByRole("button", {
				name: "Edit as draft",
			}).length === 1
		)
			row = row.parentElement;
		const subject = unsent.find((candidate) =>
			row.textContent?.includes(candidate),
		);
		await userEvent.click(first);

		const field = await page().findByPlaceholderText("Subject");
		await waitFor(() => expect(field).toHaveValue(subject));
		const others = unsent.filter((candidate) => candidate !== subject);
		await expect(page().getByText(others[0] ?? "")).toBeVisible();
	},
};

export const ReplyUnderTheMessage: Story = {
	args: { url: messageUrl("q3-planning") },
	play: async () => {
		await page().findByRole("heading", { level: 1, name: "Q3 planning" });
		await userEvent.click(page().getByRole("button", { name: "Reply" }));

		const subject = await page().findByPlaceholderText("Subject");
		await waitFor(() => expect(subject).toHaveValue("Re: Q3 planning"));
		await expect(page().getByTestId("conversation-messages")).toBeVisible();

		const search = page().getByLabelText("Search mail");
		await userEvent.type(search, "invoice");
		await expect(search).toHaveFocus();
		await expect(page().getAllByLabelText("To:")).toHaveLength(1);
		await expect(subject).toHaveValue("Re: Q3 planning");
		await expect(page().getByTestId("conversation-messages")).toBeVisible();
	},
};
