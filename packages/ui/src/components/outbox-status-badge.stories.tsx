import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	type OutboxStatus,
	OutboxStatusBadge,
	outboxStatusConfig,
} from "./outbox-status-badge.js";

const meta: Meta<typeof OutboxStatusBadge> = {
	title: "Design System/Mail/OutboxStatusBadge",
	component: OutboxStatusBadge,
};
export default meta;

type Story = StoryObj<typeof OutboxStatusBadge>;

const STATUSES = Object.keys(outboxStatusConfig) as OutboxStatus[];

export const Every: Story = {
	render: () => (
		<div className="flex flex-wrap items-center gap-3 p-4">
			{STATUSES.map((status) => (
				<OutboxStatusBadge key={status} status={status} />
			))}
		</div>
	),
};
