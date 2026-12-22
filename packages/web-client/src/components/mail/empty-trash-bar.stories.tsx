import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	foldersOf,
	mailboxIdFor,
	mailWorld,
	PERSONAL,
	WORK,
} from "../../mocks/story-frame/mail-world";
import { EmptyTrashBar } from "./EmptyTrashBar";

/**
 * Emptying Trash from the mailbox pane, and the three refusals the server can
 * answer with (#847).
 *
 * The strip sits where the Spam rescue banner sits — above the list, in flow —
 * and the button always acts. Nothing here is pre-refused from what the client
 * believes the Trash appointment is: the press reaches the server and the 409
 * is the authority, so a folder nobody has tried to empty carries no warning.
 * A refusal is a standing fact about the account rather than an event, so it
 * lands under the button and stays there until the user repairs it.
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
	isEmptying: false,
	trashFolderLabel: "Deleted Items",
	onEmpty: noop,
	onRepair: noop,
	children: <TrashList />,
};

const Frame = ({ children }: { children: React.ReactNode }) => (
	<div className="h-[520px] w-full max-w-2xl overflow-hidden border border-border bg-background">
		{children}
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

/** The question takes the button's place and says what is erased. */
export const Asks: Story = {
	...Idle,
	play: async ({ canvas }) => {
		await userEvent.click(canvas.getByRole("button", { name: "Empty Trash" }));
		await expect(
			canvas.getByText(
				"Empty Trash? 128 messages are erased from the mail server and cannot be restored.",
			),
		).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Cancel" })).toHaveFocus();
	},
};

/** The press is in flight: the button says so and refuses a second one. */
export const Emptying: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} isEmptying />
		</Frame>
	),
};

/**
 * What the run reported, straight from the service. A second press re-marks
 * the same rows and honestly reports the same N — never 0 over an expunge.
 */
export const Emptied: Story = {
	render: () => (
		<Frame>
			<EmptyTrashBar {...base} deletedCount={128} />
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

const trashLink = (accountId: string) => {
	const link = document.querySelector<HTMLElement>(
		`a[href*="${mailboxIdFor(accountId, "Trash")}"]`,
	);
	if (!link) throw new Error("no link to that Trash folder");
	return link;
};

/** A question asked over one account's Trash is not open over another's. */
export const AsksPerFolder: Story = {
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					mailboxes: [PERSONAL, WORK].flatMap((accountId) =>
						foldersOf(accountId).map((folder) => ({
							...folder,
							messageCount: 12,
						})),
					),
				}),
			),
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
