import type { Meta, StoryObj } from "@storybook/react";
import { Trash } from "../icons.js";
import { RowActions } from "./row-actions.js";

const meta: Meta<typeof RowActions> = {
	title: "Layout/RowActions",
	component: RowActions,
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj<typeof RowActions>;

export const SecondaryWithDestructive: Story = {
	name: "Secondary + destructive",
	args: {
		actions: [{ label: "Manage", onClick: () => undefined }],
		destructive: {
			label: "Delete",
			icon: <Trash className="size-3.5" />,
			iconOnly: true,
			onClick: () => undefined,
		},
	},
};

export const Reconnect: Story = {
	args: {
		actions: [
			{ label: "Reconnect", variant: "secondary", onClick: () => undefined },
		],
		destructive: {
			label: "Delete",
			icon: <Trash className="size-3.5" />,
			iconOnly: true,
			onClick: () => undefined,
		},
	},
};

export const Reconnecting: Story = {
	args: {
		actions: [
			{
				label: "Reconnect",
				variant: "secondary",
				busy: true,
				busyLabel: "Redirecting…",
				onClick: () => undefined,
			},
		],
	},
};
