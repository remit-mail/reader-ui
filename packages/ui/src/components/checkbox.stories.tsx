import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { Checkbox } from "./checkbox.js";
import { Switch } from "./switch.js";

const meta: Meta<typeof Checkbox> = {
	title: "Primitives/Checkbox & Switch",
	component: Checkbox,
	parameters: { layout: "padded" },
	decorators: [
		(Story) => (
			<div className="mx-auto max-w-sm rounded-xl border border-line bg-surface p-4">
				<Story />
			</div>
		),
	],
};
export default meta;

type Story = StoryObj<typeof Checkbox>;

export const Labelled: Story = {
	render: () => {
		const [checked, setChecked] = useState(true);
		return (
			<Checkbox
				label="Move these out of Spam"
				description="You can undo this later"
				checked={checked}
				onChange={(e) => setChecked(e.target.checked)}
			/>
		);
	},
};

export const Unchecked: Story = {
	tags: ["!dev"],
	render: () => {
		const [checked, setChecked] = useState(false);
		return (
			<Checkbox
				label="Keep me posted"
				checked={checked}
				onChange={(e) => setChecked(e.target.checked)}
			/>
		);
	},
};

export const Indeterminate: Story = {
	render: () => (
		<Checkbox
			label="Some selected"
			description="Tri-state, e.g. a select-all header"
			indeterminate
			checked={false}
			onChange={() => {}}
		/>
	),
};

export const BareControl: Story = {
	name: "Bare control (no label)",
	render: () => {
		const [checked, setChecked] = useState(true);
		return (
			<div className="flex items-center gap-3">
				<Checkbox
					aria-label="Select row"
					checked={checked}
					onChange={(e) => setChecked(e.target.checked)}
				/>
				<span className="text-sm text-fg-muted">
					Embedded in a row that owns the touch target
				</span>
			</div>
		);
	},
};

type SwitchStory = StoryObj<typeof Switch>;

const switchStory = (args: SwitchStory["args"]): SwitchStory => ({
	render: (props) => <Switch {...props} />,
	args: { "aria-label": "Use the model", onToggle: () => {}, ...args },
});

export const SwitchOn: SwitchStory = switchStory({ checked: true });

export const SwitchOff: SwitchStory = switchStory({ checked: false });

export const SwitchAriaDisabled: SwitchStory = switchStory({
	checked: false,
	"aria-disabled": true,
});
