import { clockAt } from "@remit/test-dom/clock";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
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
		"msg-answer": `<p>Two together, row six. See you there!</p>
			<p>On Wednesday, Harbour Cinema wrote:</p>
			<blockquote type="cite"><p>Where would you like to sit?</p>
			<p>Rows four to nine are still free.</p></blockquote>`,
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

const frame = () =>
	document.querySelector<HTMLIFrameElement>('iframe[title="Email content"]');

/** Alone, an email doesn't fold, and a blocked picture leaves its own shape. */
export const OneEmail: Story = {
	play: async () => {
		const email = await emails();
		await expect(email.getByTestId("message-date")).toHaveTextContent(
			/^\d+:00( [AP]M)?$/,
		);
		await expect(email.queryByLabelText("Collapse message")).toBeNull();

		const pictures = () => [...(frame()?.contentDocument?.images ?? [])];
		await waitFor(() => expect(pictures()).toHaveLength(3), routeLoad);
		const ratios = pictures().map(({ width, height }) => width / height);
		await expect(ratios[0]).toBeCloseTo(10, 0);
		await expect(ratios[1]).toBeCloseTo(1.5, 1);
		await expect(ratios[2]).toBeGreaterThan(2);
	},
};

/**
 * The year shows only on mail from another year. Who the email went to waits for
 * a tap on the sender, and the older email it quotes for a tap on its line.
 */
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

		await expect(list.queryByText("To:")).toBeNull();
		await userEvent.click(
			await list.findByRole("button", { name: /^Priya Shah/ }),
		);
		await expect(list.getByText("To:")).toBeVisible();

		const quote = () => frame()?.contentDocument?.querySelector("details");
		await waitFor(() => expect(quote()?.open).toBe(false), routeLoad);
		const folded = frame()?.clientHeight ?? 0;
		quote()?.querySelector("summary")?.click();
		await waitFor(() => expect(frame()?.clientHeight).toBeGreaterThan(folded));
	},
};

/** What is rarely done to one email is in Message details, not under More. */
export const RareActions: Story = {
	play: async () => {
		await emails();
		const page = within(document.body);
		await userEvent.click(await page.findByRole("button", { name: /^More/ }));
		const details = await page.findByRole("button", {
			name: "Message details",
		});
		await expect(page.queryByText("Show raw email")).toBeNull();
		await userEvent.click(details);
		await expect(
			await page.findByRole("button", { name: "Trust this sender" }),
		).toBeVisible();
		await userEvent.click(page.getByRole("button", { name: "Show raw email" }));
		await waitFor(() => expect(frame()).toBeNull());
		await userEvent.click(
			await page.findByRole("button", { name: "Show formatted" }),
		);
		await waitFor(() => expect(frame()).not.toBeNull(), routeLoad);
	},
};
