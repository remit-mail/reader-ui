import type { Meta, StoryObj } from "@storybook/react-vite";
import { delay, HttpResponse, http } from "msw";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	foldersOf,
	HOUR,
	type MailWorld,
	mailboxIdFor,
	mailWorld,
	NOW,
	PERSONAL,
	WORK,
} from "../../mocks/story-frame/mail-world";
import { makeThreadMessage } from "../../test-support/fixtures";
import { EmptyTrashBar } from "./EmptyTrashBar";

/**
 * Emptying Trash from the mailbox pane, and why it can be refused (#847).
 *
 * The strip sits where the Spam rescue banner sits — above the list, in flow. A
 * press asks the server how much is in it, and then asks the user about that mail.
 * A folder nobody has tried to empty carries no warning. A refusal lands under
 * the button and stays there until the user repairs it.
 */
const meta: Meta<typeof EmptyTrashBar> = {
	title: "Playground/Shipped/Mail/Empty trash",
	component: EmptyTrashBar,
	parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj<typeof EmptyTrashBar>;

const noop = () => {};

const TrashList = () => (
	<ul className="divide-y divide-border">
		{[
			["Re: invoice 4421", "Bookkeeping"],
			["Your parcel could not be delivered", "PostNL"],
			["Weekly digest", "Hacker Newsletter"],
		].map(([subject, from]) => (
			<li key={subject} className="px-3 py-3">
				<p className="text-dense text-foreground">{subject}</p>
				<p className="text-xs text-faint">{from}</p>
			</li>
		))}
	</ul>
);

const base = {
	messageCount: 128,
	isAsking: false,
	isEmptying: false,
	trashFolderLabel: "Deleted Items",
	onAsk: noop,
	onCancel: noop,
	onEmpty: noop,
	onRepair: noop,
};

const Frame = ({ children }: { children: React.ReactNode }) => (
	<div className="h-[520px] w-full max-w-2xl overflow-hidden border border-border bg-background">
		{children}
		<TrashList />
	</div>
);

/** The folder holds mail, so the verb is offered — quietly, and to the right. */
export const Idle: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} />
		</Frame>
	),
};

/** The messages are being read, so there is nothing to agree to yet. */
export const Reading: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} isAsking />
		</Frame>
	),
	play: async ({ canvas }) => {
		await expect(
			canvas.getByRole("button", { name: /Empty Trash/ }),
		).toBeDisabled();
		await expect(canvas.getByRole("button", { name: "Cancel" })).toBeEnabled();
	},
};

/** The question takes the button's place and says what is erased. */
export const Asks: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} isAsking countedMessages={128} />
		</Frame>
	),
	play: async ({ canvas }) => {
		await expect(
			canvas.getByText(
				"Empty Trash? 128 messages are erased from the mail server and cannot be restored.",
			),
		).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Cancel" })).toHaveFocus();
	},
};

/** Trash is being emptied: the button says so and refuses a second press. */
export const Emptying: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} isEmptying />
		</Frame>
	),
};

/**
 * reader matched the folder by name and nobody confirmed it. The words are
 * `deleteConfirmationCopy`'s, so the dialog and this strip say the same thing.
 */
export const RefusedUnconfirmed: Story = {
	name: "Refused (unconfirmed)",
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} refusalReason="unconfirmed" />
		</Frame>
	),
};

/** The folder the user chose is gone from the mail server, and is named. */
export const RefusedStale: Story = {
	name: "Refused (stale)",
	render: () => (
		<Frame>
			<EmptyTrashBar
				{...base}
				refusalReason="stale"
				staleFolderLabel="Archive/Bin"
			/>
		</Frame>
	),
};

/** Nothing on this account is set as Trash, so there is nothing to empty. */
export const RefusedNone: Story = {
	name: "Refused (none)",
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} refusalReason="none" />
		</Frame>
	),
};

/** The messages couldn't be read, so nothing is asked and nothing is erased. */
export const Unread: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} refusalReason="unread" />
		</Frame>
	),
};

/** Mail came or went after the question, so it is asked again with the new number. */
export const AsksAgain: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} isAsking hasChanged countedMessages={131} />
		</Frame>
	),
};

/** The same, for somebody who had left the folder by then. */
export const Changed: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} refusalReason="changed" />
		</Frame>
	),
};

/** All that Trash shows is still being moved there. */
export const Arriving: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} refusalReason="arriving" />
		</Frame>
	),
};

/** The sidebar's count was behind: the folder held nothing when it was read. */
export const AlreadyEmpty: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} refusalReason="empty" />
		</Frame>
	),
};

const trashLink = (accountId: string) => {
	const link = document.querySelector<HTMLElement>(
		`a[href*="${mailboxIdFor(accountId, "Trash")}"]`,
	);
	if (!link) throw new Error("no link to that Trash folder");
	return link;
};

/** Counts the mail in Trash, and erases what was counted. */
const emptyTrashHandlers = (world: MailWorld) => {
	const contents = () => ({
		messageCount: world.threads.length,
		arrivingCount: 0,
		confirmation: world.threads.map((row) => row.messageId).join(" "),
	});
	return [
		http.get("/api/accounts/:accountId/trash", () =>
			HttpResponse.json(contents()),
		),
		http.post("/api/accounts/:accountId/trash/empty", async ({ request }) => {
			const agreed = new URL(request.url).searchParams.get("confirmation");
			await delay(400);
			if (agreed !== contents().confirmation)
				return HttpResponse.json(
					{ code: "trash_changed", message: "Trash changed" },
					{ status: 409 },
				);
			const deletedCount = world.threads.length;
			world.threads = [];
			return HttpResponse.json({ deletedCount });
		}),
	];
};

/** A question asked over one account's Trash is not open over another's. */
export const AsksPerFolder: Story = {
	parameters: {
		msw: {
			handlers: (() => {
				const world = mailWorld({
					mailboxes: [PERSONAL, WORK].flatMap((accountId) =>
						foldersOf(accountId).map((folder) => ({
							...folder,
							messageCount: 12,
						})),
					),
				});
				return [...emptyTrashHandlers(world), ...mailHandlers(world)];
			})(),
		},
	},
	globals: { viewport: { value: "desktop", isRotated: false } },
	render: () => <AppStory url={`/mail/${mailboxIdFor(WORK, "Trash")}`} />,
	play: async () => {
		const offer = () =>
			screen.findByRole("button", { name: "Empty Trash" }, { timeout: 5000 });
		await offer();
		await userEvent.click(await waitFor(() => trashLink(PERSONAL)));
		await waitFor(() =>
			expect(trashLink(PERSONAL)).toHaveAttribute("aria-current", "page"),
		);
		await userEvent.click(await offer());
		await screen.findByRole("button", { name: "Cancel" });

		await userEvent.click(trashLink(WORK));
		await waitFor(() =>
			expect(trashLink(WORK)).toHaveAttribute("aria-current", "page"),
		);
		await offer();
		await expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
	},
};

const trashOf = (count: number) => {
	const mailboxId = mailboxIdFor(PERSONAL, "Trash");
	return mailWorld({
		mailboxes: [PERSONAL, WORK].flatMap((accountId) =>
			foldersOf(accountId).map((folder) => ({
				...folder,
				messageCount: folder.mailboxId === mailboxId ? count : 0,
			})),
		),
		threads: Array.from({ length: count }, (_, at) =>
			makeThreadMessage({
				messageId: `binned-${at}`,
				threadId: `binned-thread-${at}`,
				accountId: PERSONAL,
				mailboxId,
				subject: `Old newsletter ${at + 1}`,
				fromName: "Garden Club",
				sentDate: NOW - at * HOUR,
			}),
		),
	});
};

/** The button in the app: it asks about the mail the server counted. */
export const InTheApp: Story = {
	parameters: {
		msw: {
			handlers: (() => {
				const world = trashOf(12);
				return [...emptyTrashHandlers(world), ...mailHandlers(world)];
			})(),
		},
	},
	render: () => <AppStory url={`/mail/${mailboxIdFor(PERSONAL, "Trash")}`} />,
	play: async () => {
		await userEvent.click(
			await screen.findByRole(
				"button",
				{ name: "Empty Trash" },
				{ timeout: 5000 },
			),
		);
		await screen.findByText(/^Empty Trash\? 12 messages are erased/);
	},
};
export const InTheAppPhone: Story = {
	...InTheApp,
	globals: { viewport: { value: "mobile", isRotated: false } },
};
