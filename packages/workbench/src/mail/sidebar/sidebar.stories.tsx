import { type NavAccount, NavSidebar } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react";
import { expect, userEvent, within } from "storybook/test";
import { accounts } from "./fixtures";

const meta: Meta<typeof NavSidebar> = {
	title: "Mail/Sidebar",
	component: NavSidebar,
	parameters: { layout: "fullscreen" },
	args: {
		accounts,
		inboxUnseen: 7,
		onSelectNav: () => undefined,
	},
	render: (args) => (
		<div className="h-screen w-64 border-r border-border">
			<NavSidebar {...args} />
		</div>
	),
};
export default meta;

type Story = StoryObj<typeof NavSidebar>;

export const Default: Story = { args: { selectedNavId: "personal-inbox" } };

export const Drawer: Story = {
	args: { selectedNavId: "personal-inbox", variant: "drawer" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const rows = [
			canvas.getByRole("button", { name: /unified inbox/i }),
			canvas.getAllByRole("button", { name: /personal/i })[0],
			canvas.getAllByRole("button", { name: /folders/i })[0],
		];
		for (const row of rows) {
			await expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(
				44,
			);
		}
	},
};

export const WithLabels: Story = {
	args: {
		selectedNavId: "label:priority",
		labels: [
			{ id: "label:priority", name: "Priority", color: "Red" },
			{ id: "label:promoties", name: "Promoties", color: "Orange" },
			{ id: "label:notifications", name: "Notifications", color: "Default" },
		],
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const entries = canvas
			.getAllByRole("button")
			.map((button) => button.textContent);
		await expect(entries.slice(0, 4)).toEqual([
			"Unified inbox7",
			"Priority",
			"Promoties",
			"Notifications",
		]);
	},
};

/**
 * A Hostnet-shaped account: every folder is nested under the "INBOX/" personal
 * namespace and only Spam carries a SPECIAL-USE flag, yet the adapter resolves
 * roles + canonical labels so the kit still pins Inbox/Drafts/Sent/Archive/
 * Spam/Trash and shows the real "Nieuwsbrieven" user folder under Folders.
 */
const hostnetAccount: NavAccount = {
	id: "acct-hostnet",
	label: "Hostnet",
	email: "hostnet-user@example.com",
	hierarchyDelimiter: "/",
	mailboxes: [
		{
			id: "hn-inbox",
			name: "Inbox",
			role: "inbox",
			fullPath: "INBOX",
			unseen: 8,
		},
		{
			id: "hn-drafts",
			name: "Drafts",
			role: "drafts",
			fullPath: "INBOX/Drafts",
		},
		{ id: "hn-sent", name: "Sent", role: "sent", fullPath: "INBOX/Sent" },
		{
			id: "hn-archive",
			name: "Archive",
			role: "archive",
			fullPath: "INBOX/Archive",
		},
		{
			id: "hn-spam",
			name: "Spam",
			role: "junk",
			fullPath: "INBOX/Spam",
			unseen: 3,
		},
		{
			id: "hn-trash",
			name: "Trash",
			role: "trash",
			fullPath: "INBOX/Deleted Messages",
		},
		{
			id: "hn-news",
			name: "Nieuwsbrieven",
			fullPath: "INBOX/Nieuwsbrieven",
			unseen: 2,
		},
	],
};

export const UnavailableSharedFolder: Story = {
	args: {
		accounts: [
			{
				...hostnetAccount,
				mailboxes: [
					...hostnetAccount.mailboxes,
					{
						id: "hn-shared",
						name: "Team",
						fullPath: "Shared/Team",
						note: {
							kind: "unavailable",
							text: "The mail server refuses to open this folder. Check its permissions on the server, or unsubscribe from it.",
						},
					},
				],
			},
		],
		selectedNavId: "hn-inbox",
	},
};

export const NestedFolders: Story = {
	args: {
		accounts: [
			{
				...hostnetAccount,
				mailboxes: [
					...hostnetAccount.mailboxes,
					{
						id: "hn-news-tech",
						name: "Tech",
						fullPath: "INBOX/Nieuwsbrieven/Tech",
						unseen: 5,
					},
					{
						id: "hn-news-tech-rust",
						name: "Rust",
						fullPath: "INBOX/Nieuwsbrieven/Tech/Rust",
					},
					{ id: "hn-receipts", name: "Receipts", fullPath: "INBOX/Receipts" },
				],
			},
		],
		selectedNavId: "hn-receipts",
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByText("Rust")).toBeInTheDocument();
		await userEvent.click(
			canvas.getByRole("button", { name: "Collapse Nieuwsbrieven" }),
		);
		await expect(canvas.queryByText("Tech")).not.toBeInTheDocument();
		await expect(canvas.queryByText("Rust")).not.toBeInTheDocument();
		await userEvent.click(
			canvas.getByRole("button", { name: "Expand Nieuwsbrieven" }),
		);
		await expect(canvas.getByText("Rust")).toBeInTheDocument();
	},
};

export const LoadError: Story = {
	args: {
		accounts: [
			{
				id: "acct-personal",
				label: "Personal",
				email: "reader@example.com",
				hierarchyDelimiter: "/",
				status: "error",
				onRetry: () => undefined,
				mailboxes: [],
			},
		],
		selectedNavId: "inbox",
	},
};
