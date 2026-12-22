import type { Decorator, Meta, StoryObj } from "@storybook/react";
import { expect, within } from "storybook/test";
import { ArrowLeft, Menu } from "../icons.js";
import { PaneHeader } from "./pane-header.js";
import { Button } from "./ui/button.js";

const listPaneFrame: Decorator = (Story) => (
	<div
		className="overflow-hidden rounded-lg border border-border bg-background"
		style={{ width: 360 }}
	>
		<Story />
	</div>
);

const meta: Meta<typeof PaneHeader> = {
	title: "Layout/PaneHeader",
	component: PaneHeader,
	parameters: { layout: "centered" },
	decorators: [listPaneFrame],
	args: { title: "Outbox" },
};
export default meta;

type Story = StoryObj<typeof PaneHeader>;

export const Title: Story = {
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("heading", { level: 1, name: "Outbox" }),
		).toBeVisible();
	},
};

export const WithMenuAndCount: Story = {
	args: {
		leading: (
			<Button variant="ghost" size="icon-sm" aria-label="Menu">
				<Menu />
			</Button>
		),
		children: <span className="shrink-0 text-xs text-faint">3 messages</span>,
	},
};

export const BackOnly: Story = {
	args: {
		title: undefined,
		leading: (
			<Button variant="ghost" size="sm">
				<ArrowLeft />
				Back to Inbox
			</Button>
		),
	},
	play: async ({ canvasElement }) => {
		await expect(within(canvasElement).queryByRole("heading")).toBeNull();
	},
};

export const Blank: Story = { args: { title: undefined } };

export const LongTitle: Story = {
	args: {
		title:
			"Consolidated quarterly reconciliation of the shared drive migration",
	},
};
