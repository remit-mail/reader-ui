import type { Meta, StoryObj } from "@storybook/react-vite";
import { type HttpHandler, HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	mailboxIdFor,
	mailWorld,
	threadRow,
	WORK,
} from "../../mocks/story-frame/mail-world";

const LENGTH = 130;
const routeLoad = { timeout: 5000 };

const world = mailWorld({
	threads: Array.from({ length: LENGTH }, (_, index) =>
		threadRow({
			id: `turn-${LENGTH - index}`,
			inThread: "rota",
			accountId: WORK,
			fromName: `Colleague ${LENGTH - index}`,
			fromEmail: `colleague-${LENGTH - index}@acme.example`,
			subject: "Rota for the front desk",
			snippet: "I can take that shift, if nobody else wants it.",
			category: "personal",
			ago: (index + 1) * 60 * 60_000,
			isRead: true,
		}),
	),
});

let olderMail = Promise.withResolvers<void>();

const laterPage = (answer: () => Promise<Response | undefined>) =>
	http.get("/api/threads/:threadId/messages", ({ request }) =>
		new URL(request.url).searchParams.has("continuationToken")
			? answer()
			: undefined,
	);

const answering = (...first: HttpHandler[]) => ({
	msw: { handlers: [...first, ...mailHandlers(world)] },
});

/**
 * A conversation of 130 mails, of which the server gives 100 at a time. It opens
 * on its newest mail, and the older ones follow below it.
 */
const meta = {
	title: "Playground/Shipped/Mail/Long conversation",
	component: AppStory,
	args: {
		url: `/mail/${mailboxIdFor(WORK, "Inbox")}/thread-rota/msg-turn-${LENGTH}`,
	},
	beforeEach: () => {
		olderMail = Promise.withResolvers();
	},
	parameters: { layout: "fullscreen", ...answering() },
	globals: { viewport: { value: "mobile", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

const conversation = () =>
	page().findByTestId("conversation-messages", {}, routeLoad);

const mails = (list: HTMLElement) =>
	list.querySelectorAll('[data-testid="message-date"]').length;

/** Scrolls to the foot of the mail that is here, where a finger would be. */
const scrollToFoot = async () => {
	const foot = (await conversation()).lastElementChild as HTMLElement;
	foot.scrollIntoView({ block: "center" });
	return foot;
};

export const Phone: Story = {
	play: async () => {
		const list = await conversation();
		await waitFor(() => expect(mails(list)).toBe(LENGTH), routeLoad);
		await expect(
			within(list).getByText(`Colleague ${LENGTH}`),
		).toBeInTheDocument();
		await expect(page().queryByText(/Load/)).toBeNull();
	},
};

export const PhoneWaitsForOlderMail: Story = {
	parameters: answering(
		laterPage(async () => {
			await olderMail.promise;
			return undefined;
		}),
	),
	play: async () => {
		const foot = await scrollToFoot();
		await expect(foot).toHaveTextContent("Loading…");
	},
};

/** The mail under the finger stays where it is when the older mail comes in. */
export const PhoneStaysPut: Story = {
	...PhoneWaitsForOlderMail,
	tags: ["!dev"],
	play: async () => {
		const foot = await scrollToFoot();
		const oldest = foot.previousElementSibling as HTMLElement;
		const before = oldest.getBoundingClientRect().top;

		olderMail.resolve();
		const list = await conversation();
		await waitFor(() => expect(mails(list)).toBe(LENGTH), routeLoad);

		await expect(oldest.getBoundingClientRect().top).toBe(before);
	},
};

export const PhoneOlderMailFails: Story = {
	parameters: answering(
		laterPage(async () => new HttpResponse(null, { status: 503 })),
	),
	play: async () => {
		const list = await conversation();
		const retry = await within(list).findByRole("button", {
			name: "Couldn't load more mail. Try again",
		});
		retry.scrollIntoView({ block: "center" });
		await expect(retry.offsetHeight).toBeGreaterThanOrEqual(44);
	},
};

export const Desktop: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async () => {
		await expect(
			await page().findByText(`${LENGTH} messages`, {}, routeLoad),
		).toBeVisible();
	},
};

/** Delete waits for the older mail: its own button turns, and Move is off. */
export const DesktopActionWaits: Story = {
	...PhoneWaitsForOlderMail,
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async () => {
		await conversation();
		const trash = page().getByRole("button", { name: "Move to Trash" });
		await userEvent.click(trash);
		await expect(await within(trash).findByRole("status")).toBeVisible();
		await expect(
			page().getByRole("button", { name: "Move to mailbox" }),
		).toBeDisabled();
	},
};
