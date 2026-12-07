import {
	type BriefFilterId,
	type MessageListKeyboard,
	MessageListPane,
	matchesBriefFilters,
	type ThreadSection,
	useListKeyboard,
} from "@remit/ui";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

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
	<div className="h-screen w-96 overflow-hidden border border-line">
		<Story />
	</div>
);

const narrowFrame: Decorator = (Story) => (
	<div
		className="overflow-hidden border border-line"
		style={{ width: 390, height: 844 }}
	>
		<Story />
	</div>
);

/**
 * A pane with no keyboard over it — a story whose rows come from elsewhere, or
 * that has no rows at all. It answers nothing and so offers nothing.
 */
const noKeyboard: MessageListKeyboard = {
	focusedId: undefined,
	handlers: {},
	ref: () => undefined,
};

/**
 * The list under the triage keyboard: j/k walk the rows, x and Space tick the
 * one under the cursor, Shift+j/k build a range and ⌘A takes them all. The
 * footer offers what is wired.
 */
function LiveList({ briefFilters = false }: { briefFilters?: boolean }) {
	const list = useListKeyboard({ isDesktop: true });
	// The pane draws the brief's chips and applies none of them, so the story
	// holds the set and narrows the rows itself — as the app's requests do (#314).
	const [chips, setChips] = useState<ReadonlySet<BriefFilterId>>(new Set());
	const briefRows = sections
		.map((section) => ({
			...section,
			threads: section.threads.filter((thread) =>
				matchesBriefFilters(thread, chips),
			),
		}))
		.filter((section) => section.threads.length > 0);
	return (
		<MessageListPane
			listTitle="Inbox"
			listMeta="3 conversations"
			sections={briefFilters ? briefRows : sections}
			flatList={!briefFilters}
			briefFilters={briefFilters}
			briefFilter={
				briefFilters
					? {
							activeFilters: chips,
							onToggleFilter: (id) =>
								setChips((prev) => {
									const next = new Set(prev);
									if (next.has(id)) next.delete(id);
									else next.add(id);
									return next;
								}),
							onClearFilters: () => setChips(new Set()),
						}
					: undefined
			}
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

export const Brief: Story = {
	render: () => <LiveList briefFilters />,
	decorators: [desktopFrame],
};

/** Fail-loud error state — the specific failure detail is surfaced under the
 *  headline (not a bare "something went wrong"), with a way back (Retry) and a
 *  place for the failure to go (Report a problem). */
export const ErrorState: Story = {
	args: {
		isDesktop: true,
		flatList: true,
		listState: "error",
		keyboard: noKeyboard,
		errorMessage: "Request timed out while loading this mailbox.",
		onRetry: () => undefined,
		onReportError: () => undefined,
	},
	decorators: [desktopFrame],
};
