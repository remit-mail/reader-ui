import type { Meta, StoryObj } from "@storybook/react-vite";
import { MobileSearchView } from "./mobile-search-view.js";
import type { Suggestion } from "./suggest-combobox.js";

const noop = () => undefined;

const suggest = (suggestions: Suggestion[], prompt?: string) => ({
	suggestions,
	prompt,
	onPick: noop,
	onCaretChange: noop,
});

const meta = {
	title: "Design System/Mail/MobileSearchView",
	component: MobileSearchView,
	globals: { viewport: { value: "mobile", isRotated: false } },
	parameters: { layout: "fullscreen" },
	args: {
		value: "garden repair",
		onChange: noop,
		onClear: noop,
		onCancel: noop,
		makeFilter: { onClick: noop },
		sections: [
			{
				id: "top",
				label: "Top matches",
				results: [
					{
						id: "r1",
						sender: "Grace Hopper",
						subject: "Garden repair on Saturday",
						snippet: "The fence is first, then the gate.",
						date: "9:42",
					},
				],
			},
		],
		suggest: suggest([
			{ value: "from:", label: "Sender…" },
			{ value: "is:unread", label: "Unread" },
			{ value: "has:attachment", label: "Has attachment" },
			{ value: "is:starred", label: "Starred" },
			{ value: "in:", label: "Folder…" },
		]),
	},
} satisfies Meta<typeof MobileSearchView>;
export default meta;

type Story = StoryObj<typeof meta>;

/** The filters to add, in a row that covers nothing. */
export const Filters: Story = {};

/** After Sender, the people the typed name can be. */
export const People: Story = {
	args: {
		value: "garden repair from:gra",
		suggest: suggest([
			{
				value: "from:grace@northwind.example",
				label: "Grace Hopper",
				hint: "grace@northwind.example",
			},
			{
				value: "from:gray@northwind.example",
				label: "Gray & Co",
				hint: "gray@northwind.example",
			},
		]),
	},
};

/** Nothing to pick yet, so the row says what to type. */
export const Prompt: Story = {
	args: {
		value: "garden repair from:",
		suggest: suggest([], "Type a name or address"),
	},
};
