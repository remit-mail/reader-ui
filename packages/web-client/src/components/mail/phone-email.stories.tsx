import { clockAt } from "@remit/test-dom/clock";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	DAY,
	HOUR,
	mailboxIdFor,
	mailWorld,
	NOW,
	PERSONAL,
	threadRow,
} from "../../mocks/story-frame/mail-world";

const mail = (id: string, inThread: string, ago: number) =>
	threadRow({
		id,
		inThread,
		accountId: PERSONAL,
		fromName: id === "answer" ? "Priya Shah" : "Harbour Cinema",
		fromEmail: `${id}@example.org`,
		subject: inThread === "programme" ? "The October programme" : "Seats",
		snippet: "Three premieres, and the late show is back.",
		category: "personal",
		ago,
		isRead: true,
	});

const picture = (name: string, size: string) =>
	`<p><img src="https://pictures.example/${name}.png" ${size} alt=""></p>`;

const world = mailWorld({
	threads: [
		mail("programme", "programme", 4 * HOUR),
		mail("answer", "seats", 2 * HOUR),
		mail("question", "seats", DAY),
		mail("last-year", "seats", 400 * DAY),
	],
	bodies: {
		"msg-programme": `<p>Three premieres this month.</p>
			${picture("strip", 'width="600" height="60"')}
			<p>The late show is back on Fridays.</p>
			${picture("still", 'width="300" height="200"')}
			<p>Tickets go on sale on Monday.</p>
			${picture("wide", 'width="100%"')}`,
	},
});

const url = (thread: string, message: string) =>
	`/mail/${mailboxIdFor(PERSONAL, "Inbox")}/thread-${thread}/msg-${message}`;

const meta = {
	title: "Playground/Shipped/Mail/Reading/Email on a phone",
	component: AppStory,
	args: { url: url("programme", "programme") },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
	globals: { viewport: { value: "mobile", isRotated: false } },
	beforeEach: clockAt(new Date(NOW).toISOString()),
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const routeLoad = { timeout: 5000 };

const emails = async () =>
	within(
		await within(document.body).findByTestId(
			"conversation-messages",
			{},
			routeLoad,
		),
	);

/** Alone, an email doesn't fold, and a blocked picture leaves its own shape. */
export const OneEmail: Story = {
	play: async () => {
		const email = await emails();
		await expect(email.getByTestId("message-date")).toHaveTextContent(
			/^\d+:00( [AP]M)?$/,
		);
		await expect(email.queryByLabelText("Collapse message")).toBeNull();

		const pictures = () => {
			const frame = document.querySelector<HTMLIFrameElement>(
				'iframe[title="Email content"]',
			);
			return [...(frame?.contentDocument?.images ?? [])];
		};
		await waitFor(() => expect(pictures()).toHaveLength(3), routeLoad);
		const ratios = pictures().map(({ width, height }) => width / height);
		await expect(ratios[0]).toBeCloseTo(10, 0);
		await expect(ratios[1]).toBeCloseTo(1.5, 1);
		await expect(ratios[2]).toBeGreaterThan(2);
	},
};

/** The year shows only on mail from another year. */
export const Conversation: Story = {
	args: { url: url("seats", "answer") },
	play: async () => {
		const list = await emails();
		await expect(list.getByLabelText("Collapse message")).toBeVisible();
		const [today, yesterday, lastYear] = list
			.getAllByTestId("message-date")
			.map((date) => date.textContent ?? "");
		await expect(today).toMatch(/^\d+:00/);
		await expect(yesterday).toMatch(/^Yesterday, \d+:00/);
		await expect(lastYear).toMatch(/2025, \d+:00/);
		for (const snippet of list.queryAllByText(/^Three premieres/))
			await expect(snippet).not.toBeVisible();
	},
};
