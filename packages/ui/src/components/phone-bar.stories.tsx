import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ReactNode, useState } from "react";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import {
	Archive,
	CalendarDays,
	EllipsisVertical,
	Folder,
	FolderInput,
	Reply,
	Search,
	SquarePen,
	Trash,
} from "../icons.js";
import { PhoneBar, type PhoneBarProps } from "./phone-bar.js";
import { Button } from "./ui/button.js";

const nothing = () => undefined;

type Bar = Omit<PhoneBarProps, "drawer">;

const listBar: Bar = {
	label: "Mail",
	tabs: [
		{ label: "Folders", icon: Folder, current: true, opens: true },
		{ label: "Calendar", icon: CalendarDays, onClick: nothing },
		{ label: "Search", icon: Search, onClick: nothing },
	],
	action: { label: "New message", icon: SquarePen, onClick: nothing },
};

const emailBar: Bar = {
	label: "Email",
	tabs: [
		{ label: "Trash", icon: Trash, onClick: nothing },
		{ label: "Archive", icon: Archive, onClick: nothing },
		{ label: "Move", icon: FolderInput, onClick: nothing },
		{ label: "More", icon: EllipsisVertical, opens: true },
	],
	action: { label: "Reply", icon: Reply, onClick: nothing },
};

function Demo({
	bar,
	title,
	rows,
	initialOpen = false,
	notice,
}: {
	bar: Bar;
	title: string;
	rows: string[];
	initialOpen?: boolean;
	notice?: ReactNode;
}) {
	const [open, setOpen] = useState(initialOpen);
	return (
		<div className="relative h-dvh overflow-hidden bg-background">
			<ul className="h-full overflow-y-auto pb-28">
				{emails.map((email) => (
					<li key={email} className="px-4 py-3 text-sm">
						{email}
					</li>
				))}
			</ul>
			<PhoneBar
				{...bar}
				tabs={bar.tabs.map((tab) =>
					tab.opens ? { ...tab, onClick: () => setOpen(true) } : tab,
				)}
				notice={notice}
				drawer={{
					title,
					open,
					onOpenChange: setOpen,
					children: (
						<ul>
							{rows.map((row) => (
								<li key={row}>
									<button
										type="button"
										className="flex min-h-11 w-full items-center rounded-md px-3 text-left hover:bg-muted"
										onClick={() => setOpen(false)}
									>
										{row}
									</button>
								</li>
							))}
						</ul>
					),
				}}
			/>
		</div>
	);
}

const emails = Array.from({ length: 20 }, (_, index) => `Email ${index + 1}`);
const folders = Array.from({ length: 30 }, (_, index) => `Folder ${index + 1}`);
const actions = ["Reply all", "Forward", "Star", "Mark as unread"];

const meta: Meta<typeof PhoneBar> = {
	title: "Layout/Phone bar",
	component: PhoneBar,
	tags: ["proposed"],
	parameters: { layout: "fullscreen" },
	globals: { viewport: { value: "mobile" } },
};
export default meta;

type Story = StoryObj<typeof PhoneBar>;

/** The bar on a list. Swipe up on it, or tap Folders. */
export const OnAList: Story = {
	render: () => <Demo bar={listBar} title="Folders" rows={folders} />,
	play: async () => {
		const opener = screen.getByRole("button", { name: "Folders" });
		await expect(opener).toHaveAttribute("aria-haspopup", "dialog");
		await userEvent.click(opener);
		const drawer = await screen.findByRole("dialog", { name: "Folders" });
		await waitFor(() => expect(drawer).toHaveFocus());
		await userEvent.click(screen.getByRole("button", { name: "Close" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
		await waitFor(() => expect(opener).toHaveFocus());
	},
};

/** A long list keeps to 65% of the screen and scrolls under its title row. */
export const DrawerOpen: Story = {
	render: () => (
		<Demo bar={listBar} title="Folders" rows={folders} initialOpen />
	),
};

/** The same bar on an open email. Its drawer is as tall as its actions. */
export const OnAnEmail: Story = {
	render: () => <Demo bar={emailBar} title="More" rows={actions} initialOpen />,
};

/** One line on top of the bar, such as Undo. */
export const WithNotice: Story = {
	render: () => (
		<Demo
			bar={listBar}
			title="Folders"
			rows={folders}
			notice={
				<div className="relative flex items-center rounded-lg bg-card pl-4 text-sm shadow-float">
					<span className="flex-1">Moved to Archive</span>
					<Button variant="ghost" className="h-11">
						Undo
					</Button>
				</div>
			}
		/>
	),
};
