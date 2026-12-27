import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { Download } from "../icons.js";
import type { NavAccount, NavLabel, NavMailbox } from "./app-shell-types.js";
import { DrawerRow } from "./drawer-row.js";
import { PhoneDrawer } from "./phone-drawer.js";

const folder = (
	account: string,
	path: string,
	rest: Partial<NavMailbox> = {},
): NavMailbox => ({
	id: `${account}/${path}`,
	name: path.split("/").at(-1) ?? path,
	fullPath: path,
	...rest,
});

const account = (
	id: string,
	label: string,
	folders: NavMailbox[],
): NavAccount => ({
	id,
	label,
	email: `robin@${id}.example`,
	hierarchyDelimiter: "/",
	mailboxes: [
		folder(id, "Inbox", { role: "inbox", unseen: 9 }),
		folder(id, "Drafts", { role: "drafts" }),
		folder(id, "Sent", { role: "sent" }),
		folder(id, "Archive", { role: "archive" }),
		folder(id, "Spam", { role: "junk", unseen: 3 }),
		folder(id, "Trash", { role: "trash" }),
		...folders,
	],
});

const accounts = [
	account("personal", "Personal", [
		folder("personal", "Family"),
		folder("personal", "Family/School", { unseen: 2 }),
		folder("personal", "Newsletters", { unseen: 38 }),
	]),
	account("studio", "Studio", [
		folder("studio", "Clients", { unseen: 1 }),
		folder("studio", "Clients/Harbour museum"),
	]),
];

const labels: NavLabel[] = [
	{ id: "label:todo", name: "To do", color: "Red", unseen: 3 },
	{ id: "label:bills", name: "Bills", color: "Yellow", unseen: 2 },
	{ id: "label:orders", name: "Orders", color: "Teal" },
	{ id: "label:later", name: "Read later", color: "Purple", unseen: 12 },
];

const meta = {
	title: "Design System/Mail/PhoneDrawer",
	component: PhoneDrawer,
	args: {
		accounts,
		labels,
		selectedNavId: "inbox",
		inboxUnseen: 13,
		outboxToCheck: 2,
		onSelectNav: fn(),
		footer: <DrawerRow icon={<Download />} label="Install app" />,
	},
	beforeEach: () => localStorage.removeItem("remit.nav.drawer.labels"),
	globals: { viewport: { value: "mobile", isRotated: false } },
	decorators: [
		(Story) => (
			<div className="bg-card px-3">
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof PhoneDrawer>;
export default meta;

type Story = StoryObj<typeof meta>;

/** One account is open. Opening the other closes it and puts it last. */
export const Default: Story = {
	args: { defaultAccountId: "studio" },
	play: async ({ args, canvasElement }) => {
		const drawer = within(canvasElement);
		const open = (name: string) =>
			drawer.getByRole("button", { name }).getAttribute("aria-expanded");
		await expect([open("Personal"), open("Studio")]).toEqual(["false", "true"]);
		await userEvent.click(drawer.getByRole("button", { name: "Personal" }));
		await expect([open("Personal"), open("Studio")]).toEqual(["true", "false"]);
		await userEvent.click(
			drawer.getByRole("button", { name: "School, 2 unread" }),
		);
		await expect(args.onSelectNav).toHaveBeenCalledWith(
			"personal/Family/School",
		);
	},
};

/** The labels wait behind one row, and the next drawer opens as this one was left. */
export const Labels: Story = {
	play: async ({ canvasElement, mount }) => {
		await mount();
		const drawer = within(canvasElement);
		const row = () => drawer.getByRole("button", { name: "Labels" });
		await expect(drawer.queryByRole("button", { name: /^Bills/ })).toBeNull();
		await userEvent.click(row());
		await expect(drawer.getByRole("button", { name: /^Bills/ })).toBeVisible();
		await mount();
		await expect(row()).toHaveAttribute("aria-expanded", "true");
	},
};

/** Folded, the row stands for the label that is open. */
export const InALabel: Story = {
	args: { selectedNavId: "label:bills" },
	play: async ({ canvasElement }) => {
		const row = within(canvasElement).getByRole("button", { name: "Labels" });
		await expect(row).toHaveAttribute("aria-current", "true");
		await userEvent.click(row);
		await expect(row).not.toHaveAttribute("aria-current");
	},
};

export const InAFolder: Story = {
	args: { selectedNavId: "studio/Clients/Harbour museum" },
};

/** A folder that can't be opened says why, and a muted account says it is muted. */
export const Trouble: Story = {
	args: {
		defaultAccountId: "studio",
		accounts: [
			{ ...accounts[0], muted: true },
			{
				...accounts[1],
				mailboxes: [
					folder("studio", "Inbox", {
						role: "inbox",
						note: { kind: "failure", text: "Couldn't mark as read" },
					}),
					folder("studio", "Team", {
						note: {
							kind: "unavailable",
							text: "The mail server refuses to open this folder.",
						},
					}),
				],
			},
		],
	},
};

export const Loading: Story = {
	args: {
		accounts: accounts.map((each) => ({
			...each,
			status: "loading",
			mailboxes: [],
		})),
	},
};

export const LoadError: Story = {
	args: {
		accounts: accounts.map((each) => ({
			...each,
			status: "error",
			mailboxes: [],
			onRetry: fn(),
		})),
	},
};
