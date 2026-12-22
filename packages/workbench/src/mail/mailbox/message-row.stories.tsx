import { ComfortableRow, type ThreadRowData } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";

const read: ThreadRowData = {
	id: "r-read",
	accountId: "a1",
	fromName: "Alex Rivera",
	fromEmail: "alex@example.com",
	subject: "Re: Q3 planning notes",
	snippet: "Sounds good — I pushed the deck to the shared drive.",
	timeLabel: "9:42",
	isRead: true,
};

const unread: ThreadRowData = {
	id: "r-unread",
	accountId: "a1",
	fromName: "Priya Nair",
	fromEmail: "priya@example.com",
	subject: "Design review tomorrow",
	snippet: "Can we move it to 2pm? I have a conflict in the morning.",
	timeLabel: "8:15",
	isRead: false,
	messageCount: 3,
};

const starred: ThreadRowData = {
	id: "r-starred",
	accountId: "a1",
	fromName: "Sam Okafor",
	fromEmail: "sam@example.com",
	subject: "Contract signed",
	snippet: "Attaching the countersigned PDF for your records.",
	timeLabel: "Mon",
	isRead: true,
	starred: true,
};

const suspected: ThreadRowData = {
	id: "r-suspected",
	accountId: "a1",
	fromName: "Account Security",
	fromEmail: "no-reply@secure-update.example",
	subject: "Verify your account immediately",
	snippet: "Your account will be suspended unless you confirm now.",
	timeLabel: "Tue",
	isRead: false,
	spam: {
		label: { labelId: "label-phishing", name: "Phishing", color: "Red" },
		suspected: true,
	},
};

const suspectedInInbox: ThreadRowData = {
	...suspected,
	id: "r-suspected-inbox",
	folder: { role: "inbox" },
};

const meta: Meta = {
	title: "Mail/Mailbox",
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj;

const List = ({ children }: { children: React.ReactNode }) => (
	<div className="w-md divide-y divide-border rounded-md border border-border">
		{children}
	</div>
);

export const States: Story = {
	render: () => (
		<List>
			<ComfortableRow thread={unread} active />
			<ComfortableRow thread={read} focused />
			<ComfortableRow thread={starred} />
			<ComfortableRow thread={suspected} />
			<ComfortableRow thread={suspectedInInbox} />
		</List>
	),
};
