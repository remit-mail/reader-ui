import type { Meta, StoryObj } from "@storybook/react-vite";
import { delay, HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import {
	HOUR,
	MINUTE,
	mailboxIdFor,
	mailWorld,
	PERSONAL,
	threadRow,
} from "@/mocks/story-frame/mail-world";

/**
 * The bar of an open email on a phone, on the app itself. The published
 * Storybook's browser suite works it with a real finger.
 */
const INBOX = mailboxIdFor(PERSONAL, "Inbox");

const email = (
	id: string,
	fromName: string,
	subject: string,
	ago: number,
	more: Partial<Parameters<typeof threadRow>[0]> = {},
) =>
	threadRow({
		id,
		accountId: PERSONAL,
		fromName,
		fromEmail: `${id}@example.org`,
		subject,
		snippet: `${subject}, in short.`,
		category: "personal",
		ago,
		isRead: true,
		...more,
	});

const lanterns = { inThread: "lanterns" };

const threads = [
	email("seeds", "Seed library", "Seed swap on Saturday", 10 * MINUTE),
	email("booklet", "Print shop", "Your booklets are ready", 20 * MINUTE),
	email("ferry", "Ferry office", "Timetable for the winter", 30 * MINUTE),
	email("lanterns-1", "Print shop", "Lantern route", 5 * HOUR, lanterns),
	email("lanterns-2", "Choir", "Re: Lantern route", 4 * HOUR, lanterns),
	email(
		"lanterns-3",
		"Lantern festival",
		"Re: Lantern route",
		3 * HOUR,
		lanterns,
	),
	email("tram-1", "Tram museum", "Open day", 8 * HOUR, { inThread: "tram" }),
	email("tram-2", "Volunteers", "Re: Open day", 7 * HOUR, {
		inThread: "tram",
		role: "Archive",
	}),
	email("poster", "Theatre", "The poster is up", 20 * HOUR, {
		role: "Archive",
		starred: true,
	}),
	email("ticket", "Box office", "Your ticket", 21 * HOUR, { starred: true }),
	email("old", "Bike shop", "Your bike is fixed", 6 * HOUR, { role: "Trash" }),
	email("kept", "Library", "Your books are due", 7 * HOUR, { role: "Archive" }),
];

const longerThanAScreen = (name: string) =>
	Array.from(
		{ length: 30 },
		(_, index) =>
			`<p>${name}, line ${index + 1}. We meet at the bridge and walk along the water.</p>`,
	).join("");

const world = mailWorld({
	threads,
	labels: [
		{
			labelId: "label-garden",
			accountConfigId: "cfg-1",
			name: "Garden",
			color: "Green",
			createdAt: 0,
			updatedAt: 0,
			filterCount: 0,
			folders: [],
		},
	],
	bodies: {
		"msg-poster": "<p>Hung by the door, where people wait.</p>",
		"msg-seeds": "<p>Bring what you have, and an empty bag.</p>",
		"msg-booklet": longerThanAScreen("Booklets"),
		"msg-lanterns-1": longerThanAScreen("The first email"),
		"msg-lanterns-3": longerThanAScreen("The newest email"),
	},
});

const at = (id: string, thread = id, mailboxId = INBOX) =>
	`/mail/${mailboxId}/thread-${thread}/msg-${id}`;

/** Each story moves mail of its own. */
const onItsOwnMail = () => ({
	msw: { handlers: mailHandlers(world, { remembersMoves: true }) },
});

const meta = {
	title: "Mail/Email bar",
	component: AppStory,
	args: { url: at("seeds") },
	parameters: { layout: "fullscreen", ...onItsOwnMail() },
	globals: { viewport: { value: "mobile", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);
const bar = async () =>
	within(await page().findByRole("navigation", { name: "Email" }));
const press = async (name: string) =>
	userEvent.click(await (await bar()).findByRole("button", { name }));
const listIsBack = () =>
	waitFor(() =>
		expect(
			page().queryByRole("button", { name: "Back to messages" }),
		).toBeNull(),
	);
const listHolds = async (gone: string, kept: string) => {
	await listIsBack();
	await expect(await page().findByText(kept)).toBeVisible();
	await waitFor(() => expect(page().queryByText(gone)).toBeNull());
};

/** The line fades in. */
const undoSays = (title: string) =>
	waitFor(() => expect(page().getByText(title)).toBeVisible());

/** Where the browser suite swipes from email to email and presses the bar. */
export const Swipes: Story = { parameters: onItsOwnMail() };

export const ShortEmail: Story = {
	play: async () => {
		await press("Archive");
		await listHolds("Seed swap on Saturday", "Your booklets are ready");
		await undoSays("Moved to Archive");
		await userEvent.click(page().getByRole("button", { name: "Undo" }));
		await expect(
			await page().findByText("Seed swap on Saturday"),
		).toBeVisible();
	},
};

export const LongEmail: Story = {
	args: { url: at("booklet") },
	parameters: onItsOwnMail(),
	play: async () => {
		await press("Trash");
		await listHolds("Your booklets are ready", "Seed swap on Saturday");
		await undoSays("Moved to Trash");
	},
};

/** Three emails, only the newest open. The bar needs no line. */
export const Conversation: Story = {
	args: { url: at("lanterns-3", "lanterns") },
	parameters: onItsOwnMail(),
	play: async () => {
		const actions = await bar();
		await expect(
			actions.getByRole("button", { name: "Archive" }),
		).toBeVisible();
		await expect(page().queryByText("Email from Lantern festival")).toBeNull();
	},
};

/**
 * An older email opened from the list. The newest one opens with it, and the bar
 * acts on the one that was opened.
 */
export const AnOlderEmailFromTheList: Story = {
	args: { url: at("lanterns-1", "lanterns") },
	parameters: onItsOwnMail(),
	play: async () => {
		await expect(
			await page().findByText("Email from Print shop"),
		).toBeVisible();
		await press("Move");
		const folders = await page().findByRole("dialog", {
			name: /^Move to folder/,
		});
		await userEvent.click(
			within(folders).getByRole("button", { name: "Trash" }),
		);
		await listIsBack();
		await undoSays("Moved to Trash");
		await waitFor(() =>
			expect(page().queryByText("Lantern route, in short.")).toBeNull(),
		);
		await expect(
			page().getAllByText("Re: Lantern route, in short.")[0],
		).toBeVisible();
	},
};

/**
 * An address that names no email. The list shows the older one, because the newest
 * is in another folder, and the bar still acts on the newest.
 */
export const TheAddressNamesNoEmail: Story = {
	args: { url: `/mail/${INBOX}/thread-tram` },
	parameters: onItsOwnMail(),
	play: async () => {
		await expect(
			await page().findByText("Email from Volunteers"),
		).toBeVisible();
		await press("Trash");
		await listIsBack();
		await undoSays("Moved to Trash");
		await expect(page().getByText("Open day, in short.")).toBeVisible();
	},
};

let isNewestErased = false;
/** Another mail app erases that newest email. The bar goes, and doesn't take the older one. */
export const TheNewestIsGone: Story = {
	args: { url: `/mail/${INBOX}/thread-tram` },
	parameters: {
		msw: {
			handlers: [
				http.get("/api/threads/thread-tram/messages", () =>
					isNewestErased
						? HttpResponse.json({
								items: threads.filter(
									({ messageId }) => messageId === "msg-tram-1",
								),
							})
						: undefined,
				),
				...mailHandlers(world),
			],
		},
	},
	play: async () => {
		isNewestErased = false;
		await press("More");
		await userEvent.click(
			await page().findByRole("button", { name: "Apply label" }),
		);
		isNewestErased = true;
		await userEvent.click(
			await page().findByRole("button", { name: "Garden" }),
		);
		await waitFor(() =>
			expect(page().queryByRole("navigation", { name: "Email" })).toBeNull(),
		);
		await expect(page().getByText("tram-1@example.org")).toBeVisible();
	},
};

/** The next email is in the Inbox, so Archived becomes Archive after a swipe. */
export const SwipesFromTheArchive: Story = {
	args: { url: "/mail/flagged/thread-poster/msg-poster" },
	parameters: onItsOwnMail(),
};

let isErased = false;
/**
 * Another mail app erases the email while its drawer is open. The drawer closes and
 * the bar goes, so the next tap doesn't land on the email that is left.
 */
export const GoneWhileItsDrawerIsOpen: Story = {
	args: { url: at("lanterns-1", "lanterns") },
	parameters: {
		msw: {
			handlers: [
				http.get("/api/threads/thread-lanterns/messages", async () => {
					if (!isErased) return;
					await delay(800);
					return HttpResponse.json({
						items: threads.filter(
							({ messageId }) => messageId === "msg-lanterns-3",
						),
					});
				}),
				...mailHandlers(world),
			],
		},
	},
	play: async () => {
		isErased = false;
		await press("More");
		await userEvent.click(
			await page().findByRole("button", { name: "Apply label" }),
		);
		isErased = true;
		// A new label reads the conversation again.
		await userEvent.click(
			await page().findByRole("button", { name: "Garden" }),
		);
		await press("Move");
		await page().findByRole("dialog", { name: /^Move to folder/ });
		await waitFor(() => expect(page().queryByRole("dialog")).toBeNull(), {
			timeout: 3000,
		});
		await expect(
			page().queryByRole("navigation", { name: "Email" }),
		).toBeNull();
		await expect(
			page().getByRole("button", { name: "Back to messages" }),
		).toBeVisible();
	},
};

/**
 * The mail server makes the new folder only after another email is open. The move
 * was called off with the drawer, so neither email goes anywhere.
 */
const slow = { isMade: false, moves: 0, polls: 0 };
const garden = {
	...world.mailboxes[0],
	mailboxId: "mbx-garden",
	accountId: PERSONAL,
	fullPath: "Garden",
};
export const ClosedWhileTheFolderIsMade: Story = {
	parameters: {
		msw: {
			handlers: [
				http.post("/api/accounts/:accountId/mailboxes", () =>
					HttpResponse.json({ ...garden, syncStatus: "pending" }),
				),
				http.get("/api/accounts/:accountId/mailboxes/mbx-garden", () => {
					slow.polls += 1;
					return HttpResponse.json({
						...garden,
						syncStatus: slow.isMade ? "synced" : "pending",
					});
				}),
				http.post("/api/messages/move", () => {
					slow.moves += 1;
				}),
				...mailHandlers(world),
			],
		},
	},
	play: async () => {
		Object.assign(slow, { isMade: false, moves: 0, polls: 0 });
		await press("Move");
		await userEvent.type(
			await page().findByRole("searchbox", { name: "Find or make a folder" }),
			"Garden",
		);
		await userEvent.click(
			page().getByRole("button", { name: "New folder “Garden”" }),
		);
		await waitFor(() => expect(slow.polls).toBe(1));
		await userEvent.click(page().getByRole("button", { name: "Close" }));
		await waitFor(() => expect(page().queryByRole("dialog")).toBeNull());
		await userEvent.click(
			page().getByRole("button", { name: "Back to messages" }),
		);
		await userEvent.click(await page().findByText("Your booklets are ready"));
		await bar();
		slow.isMade = true;
		// Longer than the wait between two looks at the folder.
		await delay(2000);
		await expect(slow.moves).toBe(0);
		await expect(await bar()).toBeTruthy();
	},
};

/** Each open email of a conversation has a More of its own. */
export const MoreForAnotherEmail: Story = {
	args: { url: at("lanterns-1", "lanterns") },
	parameters: onItsOwnMail(),
	play: async () => {
		await userEvent.click(
			await page().findByRole("button", {
				name: "More for the email from Lantern festival",
			}),
		);
		const drawer = await page().findByRole("dialog", {
			name: "Email from Lantern festival",
		});
		await userEvent.click(
			within(drawer).getByRole("button", { name: "Move to Trash" }),
		);
		// The email the address names is still open.
		await waitFor(() =>
			expect(
				page().queryByRole("button", {
					name: "More for the email from Lantern festival",
				}),
			).toBeNull(),
		);
		await expect(
			page().getByRole("button", { name: "Back to messages" }),
		).toBeVisible();
	},
};

/** Trash erases, so it asks first and offers no undo. */
export const InTrash: Story = {
	args: { url: at("old", "old", mailboxIdFor(PERSONAL, "Trash")) },
	parameters: onItsOwnMail(),
	play: async () => {
		await press("Delete");
		const question = await page().findByRole("dialog");
		await userEvent.click(
			within(question).getByRole("button", { name: "Cancel" }),
		);
		await expect(
			page().getByRole("button", { name: "Back to messages" }),
		).toBeVisible();
	},
};

export const InArchive: Story = {
	args: { url: at("kept", "kept", mailboxIdFor(PERSONAL, "Archive")) },
	parameters: onItsOwnMail(),
	play: async () => {
		await expect(
			await (await bar()).findByRole("button", { name: "Archived" }),
		).toHaveAttribute("aria-disabled", "true");
	},
};

/** Writing has its own bar, so the email's steps aside. */
export const WhileWriting: Story = {
	parameters: onItsOwnMail(),
	play: async () => {
		await press("Reply");
		await waitFor(() =>
			expect(page().getByPlaceholderText("Subject")).toHaveValue(
				"Re: Seed swap on Saturday",
			),
		);
		await expect(
			page().queryByRole("navigation", { name: "Email" }),
		).toBeNull();
	},
};

/** An open email still folds while a reply is open above it. */
export const FoldsWhileWriting: Story = {
	args: { url: `${at("lanterns-1", "lanterns")}/reply` },
	parameters: onItsOwnMail(),
	play: async () => {
		const sender = await page().findByText("lanterns-3@example.org");
		await userEvent.click(sender);
		await waitFor(() =>
			expect(page().queryByText("lanterns-3@example.org")).toBeNull(),
		);
	},
};
