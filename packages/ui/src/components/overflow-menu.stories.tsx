import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { MailOpen, Tag } from "../icons.js";
import { OverflowMenu } from "./overflow-menu.js";
import {
	DropdownMenuItem,
	DropdownMenuSub,
	DropdownMenuSubContent,
	DropdownMenuSubTrigger,
} from "./ui/dropdown-menu.js";

const read = {
	key: "read",
	label: "Mark read",
	icon: <MailOpen />,
	onSelect: () => {},
};

const meta: Meta<typeof OverflowMenu> = {
	title: "Overlays/Overflow menu",
	component: OverflowMenu,
	decorators: [
		(Story) => (
			<div className="flex justify-end">
				<Story />
			</div>
		),
	],
	args: { label: "More actions", items: [read] },
	play: async () => {
		await userEvent.click(screen.getByRole("button", { name: "More actions" }));
	},
};
export default meta;

type Story = StoryObj<typeof OverflowMenu>;

const phone = { globals: { viewport: { value: "mobile" } } } as const;

export const WithSubmenu: Story = {
	args: {
		children: (
			<DropdownMenuSub>
				<DropdownMenuSubTrigger>
					<Tag />
					Apply label
				</DropdownMenuSubTrigger>
				<DropdownMenuSubContent>
					<DropdownMenuItem>Work</DropdownMenuItem>
					<DropdownMenuItem>Receipts</DropdownMenuItem>
				</DropdownMenuSubContent>
			</DropdownMenuSub>
		),
	},
};
export const WithSubmenuPhone: Story = { ...phone, ...WithSubmenu };

/** Escape goes back one menu at a time. */
export const EscapeLeavesSubmenuFirst: Story = {
	...WithSubmenu,
	play: async () => {
		const trigger = screen.getByRole("button", { name: "More actions" });
		await userEvent.click(trigger);
		const label = await screen.findByRole("menuitem", { name: "Apply label" });
		// The menu takes the focus after it opens; a key before that is lost.
		await waitFor(() =>
			expect(screen.getByRole("menu")).toContainElement(
				document.activeElement as HTMLElement,
			),
		);
		await userEvent.keyboard("{End}");
		await waitFor(() => expect(label).toHaveFocus());
		await userEvent.keyboard("{ArrowRight}");
		const work = await screen.findByRole("menuitem", { name: "Work" });
		await waitFor(() => expect(work).toHaveFocus());

		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(work).not.toBeInTheDocument());
		await waitFor(() => expect(label).toHaveFocus());

		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
		await waitFor(() => expect(trigger).toHaveFocus());
	},
};

/** A list longer than the screen scrolls inside the menu. */
export const ManyItems: Story = {
	args: {
		items: Array.from({ length: 24 }, (_, index) => ({
			key: `label-${index}`,
			label: `Label ${index + 1}`,
			icon: <Tag />,
			onSelect: () => {},
		})),
	},
};

export const EscapeReturnsFocus: Story = {
	play: async () => {
		const trigger = screen.getByRole("button", { name: "More actions" });
		await userEvent.click(trigger);
		await screen.findByRole("menu");
		await userEvent.keyboard("{Escape}");
		await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
		await waitFor(() => expect(trigger).toHaveFocus());
	},
};
