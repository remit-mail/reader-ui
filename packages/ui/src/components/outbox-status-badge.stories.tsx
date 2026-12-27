import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	OutboxStatusBadge,
	type OutboxWord,
	outboxWords,
} from "./outbox-status-badge.js";

const meta: Meta<typeof OutboxStatusBadge> = {
	title: "Design System/Mail/OutboxStatusBadge",
	component: OutboxStatusBadge,
};
export default meta;

type Story = StoryObj<typeof OutboxStatusBadge>;

const WORDS = Object.keys(outboxWords) as OutboxWord[];

export const Every: Story = {
	render: () => (
		<div className="flex flex-wrap items-center gap-3 p-4">
			{WORDS.map((word) => (
				<OutboxStatusBadge key={word} word={word} />
			))}
		</div>
	),
};
