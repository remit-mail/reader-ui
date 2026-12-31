import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	HOUR,
	mailboxIdFor,
	mailWorld,
	outboxMessage,
	PERSONAL,
	threadRow,
	WORK,
} from "../../mocks/story-frame/mail-world";
import { makeLabel } from "../../test-support/fixtures";

const label = makeLabel({ labelId: "label-harbour", name: "Harbour" });

/** Rows of more than one height, because a label or a category can make one taller. */
const mail = (role: "Inbox" | "Drafts", accountId: string) =>
	Array.from({ length: 60 }, (_, index) => ({
		...threadRow({
			id: `${role}-${index}`,
			accountId,
			role,
			fromName: "Harbour Cinema",
			fromEmail: "programme@cinema.example",
			subject: `Programme ${index + 1}`,
			snippet: "Three premieres, and the late show is back.",
			category: index % 3 === 0 ? "newsletter" : "personal",
			ago: (index + 1) * HOUR,
			isRead: index % 2 === 0,
			starred: true,
		}),
		labels: [label],
	}));

const world = mailWorld({
	labels: [label],
	threads: [...mail("Inbox", WORK), ...mail("Drafts", PERSONAL)],
	outbox: Array.from({ length: 30 }, (_, index) =>
		outboxMessage({
			id: `ticket-${index}`,
			accountId: PERSONAL,
			to: "box-office@cinema.example",
			subject: `Tickets ${index + 1}`,
			body: "Two seats in row six, please.",
			status: index % 3 === 0 ? "failed" : "queued",
			lastError: "The mail server did not answer.",
			ago: (index + 1) * HOUR,
		}),
	),
});

const folder = `/mail/${mailboxIdFor(WORK, "Inbox")}`;

/** Back from an email shows the list where it was, on a phone. */
const meta = {
	title: "Playground/Shipped/Mail/Back to the list",
	component: AppStory,
	args: { url: folder },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
	globals: { viewport: { value: "mobile", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);
const routeLoad = { timeout: 5000 };

/** A found word is an element of its own, so the text is read off the whole row. */
const row = (subject: string): HTMLElement | undefined =>
	Array.from(document.querySelectorAll<HTMLElement>("button")).find((button) =>
		new RegExp(`${subject}(?!\\d)`).test(button.textContent ?? ""),
	);

const found = async (subject: string): Promise<HTMLElement> => {
	await waitFor(() => expect(row(subject)).toBeDefined(), routeLoad);
	return row(subject) as HTMLElement;
};

const scrollerOf = (element: HTMLElement): HTMLElement => {
	let scroller: HTMLElement | null = element;
	while (
		scroller &&
		!(
			getComputedStyle(scroller).overflowY === "auto" &&
			scroller.scrollHeight > scroller.clientHeight
		)
	)
		scroller = scroller.parentElement;
	if (!scroller) throw new Error("the row is not inside a scroller");
	return scroller;
};

/** Long enough for the rows to be drawn and measured, and to come to rest. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 300));

const topOf = (subject: string) => row(subject)?.getBoundingClientRect().top;

/** Scrolls down in steps, as a finger does, so each row is drawn on the way. */
const scrollDownTo = async (first: string, distance: number, sees: string) => {
	await found(first);
	// The rows can be drawn anew while the rest of the page loads.
	await settled();
	const list = scrollerOf(await found(first));
	for (let at = 0; at < Math.min(distance, list.scrollHeight); at += 400) {
		list.scrollTop = at;
		await new Promise((resolve) => requestAnimationFrame(resolve));
	}
	list.scrollTop = distance;
	await settled();
	const view = list.getBoundingClientRect();
	const top = topOf(sees) ?? 0;
	await expect(list.isConnected).toBe(true);
	await expect(list.scrollTop).toBeGreaterThan(0);
	await expect(top).toBeGreaterThan(view.top);
	await expect(top).toBeLessThan(view.bottom);
	return list;
};

const openAndGoBack = async (subject: string) => {
	await userEvent.click(await found(subject));
	await userEvent.click(
		await page().findByRole("button", { name: /^Back/ }, routeLoad),
	);
	await found(subject);
	await settled();
};

const staysPut =
	(first: string, opened: string, distance: number): Story["play"] =>
	async () => {
		const list = await scrollDownTo(first, distance, opened);
		const [scrollTop, top] = [list.scrollTop, topOf(opened)];
		await openAndGoBack(opened);
		await expect(topOf(opened)).toBe(top);
		await expect(scrollerOf(await found(opened)).scrollTop).toBe(scrollTop);
	};

const inTheMiddle = staysPut("Programme 1", "Programme 17", 1003);

export const Folder: Story = { play: inTheMiddle };

export const UnifiedInbox: Story = {
	args: { url: "/mail/inbox" },
	play: inTheMiddle,
};

export const Starred: Story = {
	tags: ["!dev"],
	args: { url: "/mail/flagged" },
	play: inTheMiddle,
};

export const Label: Story = {
	tags: ["!dev"],
	args: { url: `/mail/label/${label.labelId}` },
	play: inTheMiddle,
};

export const SearchInAFolder: Story = {
	tags: ["!dev"],
	args: { url: `${folder}?q=programme` },
	play: inTheMiddle,
};

export const SearchEverywhere: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox?q=programme" },
	play: inTheMiddle,
};

export const Drafts: Story = {
	tags: ["!dev"],
	args: { url: `/mail/${mailboxIdFor(PERSONAL, "Drafts")}` },
	play: inTheMiddle,
};

export const Outbox: Story = {
	tags: ["!dev"],
	args: { url: "/mail/outbox" },
	play: staysPut("Tickets 1", "Tickets 15", 903),
};

/** The bar at the foot goes while an email is open, and the list ends sooner then. */
export const EndOfAFolder: Story = {
	tags: ["!dev"],
	play: staysPut("Programme 1", "Programme 58", Number.MAX_SAFE_INTEGER),
};

export const EndOfTheUnifiedInbox: Story = {
	tags: ["!dev"],
	args: { url: "/mail/inbox" },
	play: staysPut("Programme 1", "Programme 58", Number.MAX_SAFE_INTEGER),
};

/** The search screen makes way for the list, which has the email at the same height. */
const fromTheSearchScreen: Story["play"] = async () => {
	await found("Programme 1");
	await userEvent.click(page().getByRole("button", { name: "Search" }));
	await userEvent.type(page().getByLabelText("Search mail"), "programme");
	await userEvent.click(
		await page().findByRole("button", { name: /^Show \d+ more/ }, routeLoad),
	);
	await scrollDownTo("Programme 1", 1003, "Programme 17");
	const top = topOf("Programme 17");
	await openAndGoBack("Programme 17");
	await expect(page().getByLabelText("Search mail")).toHaveValue("programme");
	await expect(
		Math.abs((topOf("Programme 17") ?? 0) - (top ?? 0)),
	).toBeLessThan(1);
};

export const SearchScreen: Story = {
	args: { url: "/mail/inbox" },
	play: fromTheSearchScreen,
};

export const SearchScreenInAFolder: Story = {
	tags: ["!dev"],
	play: fromTheSearchScreen,
};

/** With no place to go back to, the list shows the email that was open. */
export const OpenedByItsLink: Story = {
	tags: ["!dev"],
	args: { url: `${folder}/thread-Inbox-29/msg-Inbox-29` },
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", { name: /^Back/ }, routeLoad),
		);
		const opened = await found("Programme 30");
		await settled();
		const view = scrollerOf(opened).getBoundingClientRect();
		await expect(topOf("Programme 30")).toBeGreaterThan(view.top);
		await expect(topOf("Programme 30")).toBeLessThan(view.bottom);
	},
};
