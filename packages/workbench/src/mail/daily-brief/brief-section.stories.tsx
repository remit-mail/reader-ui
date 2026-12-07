import { BriefSection, ComfortableRow } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react";

const meta: Meta<typeof BriefSection> = {
	title: "Mail/Daily brief",
	component: BriefSection,
	parameters: { layout: "fullscreen" },
	args: {
		Row: ComfortableRow,
		onSelectThread: () => undefined,
	},
	render: (args) => (
		<div className="flex h-screen w-96 flex-col border-r border-line">
			<BriefSection {...args} />
		</div>
	),
};
export default meta;

type Story = StoryObj<typeof BriefSection>;

/**
 * The rows are still in flight. Distinct from a section that came back empty:
 * the total is already known, and the treatment says the rows are coming.
 */
export const Loading: Story = {
	args: {
		section: {
			id: "marketing",
			label: "Marketing",
			threads: [],
			total: { kind: "exact", value: 3942 },
			loading: true,
		},
	},
};
