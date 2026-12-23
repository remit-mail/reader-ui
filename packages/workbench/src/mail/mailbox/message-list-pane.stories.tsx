import {
	MessageListPane,
	type ThreadSection,
	useListKeyboard,
} from "@remit/ui";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

const sections: ThreadSection[] = [
	{
		id: "today",
		label: "Today",
		threads: [
			{
				id: "t1",
				accountId: "a1",
				fromName: "Alex Rivera",
				fromEmail: "alex@example.com",
				subject: "Q3 planning notes",
				snippet: "Here are the notes from today's planning session.",
				timeLabel: "9:42",
				category: "personal",
			},
			{
				id: "t2",
				accountId: "a1",
				fromName: "Acme Billing",
				fromEmail: "billing@acme.com",
				subject: "Your invoice is ready",
				snippet: "Invoice #1042 is available to view.",
				timeLabel: "8:15",
				isRead: true,
				category: "transactional",
			},
		],
	},
	{
		id: "earlier",
		label: "Earlier",
		threads: [
			{
				id: "t3",
				accountId: "a1",
				fromName: "Weekly Digest",
				fromEmail: "news@digest.com",
				subject: "This week in tech",
				snippet: "The top stories you might have missed.",
				timeLabel: "Mon",
				category: "newsletter",
				messageCount: 3,
			},
		],
	},
];

const meta: Meta<typeof MessageListPane> = {
	title: "Mail/Mailbox",
	component: MessageListPane,
	parameters: { layout: "centered" },
	args: {
		listTitle: "Inbox",
		listMeta: "3 conversations",
		sections,
		onSelectThread: () => undefined,
	},
};
export default meta;

type Story = StoryObj<typeof MessageListPane>;

const desktopFrame: Decorator = (Story) => (
	<div className="h-screen w-96 overflow-hidden border border-border">
		<Story />
	</div>
);

const narrowFrame: Decorator = (Story) => (
	<div
		className="overflow-hidden border border-border"
		style={{ width: 390, height: 844 }}
	>
		<Story />
	</div>
);

/**
 * The list under the triage keyboard: j/k walk the rows, x and Space tick the
 * one under the cursor, Shift+j/k build a range and ⌘A takes them all. The
 * footer offers what is wired.
 */
function LiveList() {
	const list = useListKeyboard({ isDesktop: true });
	return (
		<MessageListPane
			listTitle="Inbox"
			listMeta="3 conversations"
			sections={sections}
			flatList
			isDesktop
			onSelectThread={() => undefined}
			selection={list.selection}
			keyboard={list.keyboard}
		/>
	);
}

export const DesktopList: Story = {
	render: () => <LiveList />,
	decorators: [desktopFrame],
};

export const NarrowTouchList: Story = {
	args: { isDesktop: false, flatList: true },
	decorators: [narrowFrame],
};

/** Fail-loud error state — the specific failure detail is surfaced under the
 *  headline (not a bare "something went wrong"), with a way back (Retry) and a
 *  place for the failure to go (Report a problem). */
export const ErrorState: Story = {
	args: {
		isDesktop: true,
		flatList: true,
		listState: "error",
		errorMessage: "Request timed out while loading this mailbox.",
		onRetry: () => undefined,
		onReportError: () => undefined,
	},
	decorators: [desktopFrame],
	// The shortcuts stay at the bottom of the pane, whatever stands over them.
	play: async ({ canvasElement }) => {
		const hints = canvasElement.querySelector("section footer");
		if (!hints) throw new Error("The shortcuts are gone");
		await expect(hints.getBoundingClientRect().bottom).toBe(
			hints.closest("section")?.getBoundingClientRect().bottom,
		);
	},
};
