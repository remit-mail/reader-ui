import type { Meta, StoryObj } from "@storybook/react-vite";
import { http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailboxIdFor, PERSONAL } from "@/mocks/story-frame/mail-world";
import { PARCEL_ROW, spamWorld } from "@/mocks/story-frame/spam-world";

const INBOX = mailboxIdFor(PERSONAL, "Inbox");
const JUNK = mailboxIdFor(PERSONAL, "Junk");

/**
 * The spam verdict in the mail views: the warning banner over the reading
 * pane, the Spam check section in the rail, and the row marker in the lists.
 */
const meta = {
	title: "Mail/Spam & rescue",
	component: AppStory,
	args: {
		url: `/mail/${INBOX}/${PARCEL_ROW.threadId}/${PARCEL_ROW.messageId}`,
	},
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(spamWorld()) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Suspected phishing: the danger banner leads the message, with its reason. */
export const WarnPhishing: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText(
				"Remit suspects this message impersonates someone",
			),
		).toBeVisible();
		await expect(
			canvas.getByText("It was signed by a different domain than its sender."),
		).toBeVisible();
	},
};

/** The row says Phishing, suspected, in place of the old shield. */
export const RowMarker: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${INBOX}` },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Phishing, suspected"),
		).toBeInTheDocument();
	},
};

let rescueFound: Promise<void>;
let findRescue: () => void;

/**
 * In Spam the message carries no banner: the folder and chip already say it.
 * The rescue offer arrives after the list, and the row the reader is pressing
 * stays the same row.
 */
export const MovedToSpam: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${JUNK}` },
	parameters: {
		msw: {
			handlers: [
				http.get("/api/mailboxes/:mailboxId/threads/search", async () => {
					await rescueFound;
				}),
				...mailHandlers(spamWorld()),
			],
		},
	},
	beforeEach: () => {
		rescueFound = new Promise((resolve) => {
			findRescue = resolve;
		});
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const subject = "You have won a holiday";
		const row = await canvas.findByText(subject);
		findRescue();
		await canvas.findByRole("button", { name: "Review & rescue" });
		await expect(row).toBeInTheDocument();
		await userEvent.click(row);
		await expect(
			await canvas.findByRole("heading", { name: subject }),
		).toBeVisible();
		await expect(canvas.queryByText("Remit suspects this is spam")).toBeNull();
	},
};

/** After Not spam the message keeps no banner, whatever the verdict said. */
export const ClearedByNotSpam: Story = {
	tags: ["!dev"],
	parameters: {
		msw: {
			handlers: mailHandlers(
				spamWorld({
					threads: spamWorld().threads.map((row) =>
						row.messageId === PARCEL_ROW.messageId
							? { ...row, spamCleared: true }
							: row,
					),
				}),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findAllByText("Your parcel could not be delivered"),
		).not.toHaveLength(0);
		await expect(
			canvas.queryByText("Remit suspects this message impersonates someone"),
		).toBeNull();
	},
};
