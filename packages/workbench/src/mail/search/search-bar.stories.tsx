import { SearchBar } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";

const meta: Meta<typeof SearchBar> = {
	title: "Mail/Search",
	component: SearchBar,
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj<typeof SearchBar>;

const Interactive = () => {
	const [value, setValue] = useState("");
	return (
		<div className="w-80">
			<SearchBar
				value={value}
				onChange={setValue}
				onClear={() => setValue("")}
				onClearQuery={() => setValue("")}
				globalFocusKey={false}
			/>
		</div>
	);
};

export const Focused: Story = {
	tags: ["!dev"],
	render: () => <Interactive />,
	play: async ({ canvasElement }) => {
		canvasElement
			.querySelector<HTMLInputElement>('input[aria-label="Search mail"]')
			?.focus();
	},
};
