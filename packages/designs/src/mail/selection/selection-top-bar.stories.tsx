import { SelectionTopBar } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta: Meta<typeof SelectionTopBar> = {
	title: "Mail/Selection & bulk",
	component: SelectionTopBar,
	parameters: { layout: "padded" },
	args: {
		title: "Inbox",
		onCancel: () => undefined,
		onMarkRead: () => undefined,
		onCheckAgain: () => undefined,
		onJunk: () => undefined,
		onMove: () => undefined,
		onOrganize: () => undefined,
		onDelete: () => undefined,
	},
	// Full viewport width — a fixed w-[390px] wrapper inside a 390px Storybook
	// viewport clipped the delete button off-screen in every story here.
	render: (args) => (
		<div className="w-full rounded-md border border-border">
			<SelectionTopBar {...args} />
		</div>
	),
};
export default meta;

type Story = StoryObj<typeof SelectionTopBar>;

/**
 * The whole search is selected: the count is every message it found, and the
 * notice offers a way back to the bounded selection.
 *
 * Every verb the bar carries stays available here (#114), and every one of
 * them opens the wizard, which names the search and states its count before
 * anything runs (#508). From the bar's side nothing changes, which is the
 * point: an escalated selection is a selection.
 */
export const Escalated: Story = {
	args: {
		count: 3412,
		statusLabel: 'All 3,412 matching "npm" selected',
		notice: {
			tone: "info",
			text: "",
			action: { label: "Clear selection", onClick: () => undefined },
		},
	},
};

export const EscalatedOnThePhone: Story = {
	...Escalated,
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/** Nothing is ticked: a phone starts with Select, because its rows have no checkbox. */
export const SelectOnThePhone: Story = {
	args: {
		count: 0,
		onSelect: () => undefined,
		selectAll: { checked: false, onChange: () => undefined },
	},
	globals: { viewport: { value: "mobile", isRotated: false } },
};

export const SelectingNothingYetOnThePhone: Story = {
	...SelectOnThePhone,
	args: { ...SelectOnThePhone.args, selecting: true },
};

/** The search is being read. The number moves, so a long read doesn't look stuck. */
export const Counting: Story = {
	args: {
		count: 100,
		isCounting: true,
		statusLabel: "Counting matches… 1,500 so far",
		notice: {
			tone: "info",
			text: "",
			action: { label: "Stop", onClick: () => undefined },
		},
	},
};

export const CountingOnThePhone: Story = {
	...Counting,
	globals: { viewport: { value: "mobile", isRotated: false } },
};

/**
 * A bulk delete in progress reports a running total via `statusLabel` and a
 * determinate progress bar; the delete button shows its busy spinner (never
 * disables) and the overflow verbs drop out — nothing here can act mid-delete.
 * Stop rides on the notice, the way it does while counting: the run outlives
 * the wizard's run screen, so the bar has to be able to end it too.
 */
export const DeletingWithProgress: Story = {
	args: {
		count: 3412,
		statusLabel: "Deleting 1,200 of 3,412…",
		isBusy: true,
		progress: { value: 1200, max: 3412 },
		notice: {
			tone: "info",
			text: "",
			action: { label: "Stop", onClick: () => undefined },
		},
	},
};

/** Nothing in the list to tick: "Select all" keeps its place, dimmed. */
export const NothingToTick: Story = {
	args: {
		count: 0,
		selectAll: { checked: false, disabled: true, onChange: () => undefined },
	},
};
