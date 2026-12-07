import { SearchBar } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, within } from "storybook/test";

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
		const input = within(canvasElement).getByRole("textbox", {
			name: "Search mail",
		});
		input.focus();
		await expect(input).toHaveFocus();
	},
};
