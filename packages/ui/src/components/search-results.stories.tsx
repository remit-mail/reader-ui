import type { Meta, StoryObj } from "@storybook/react";
import { SearchResults } from "./search-results.js";

const meta: Meta<typeof SearchResults> = {
	title: "Design System/Mail/SearchResults",
	component: SearchResults,
	args: {
		value: "invoice",
		onSelectResult: () => undefined,
		sections: [
			{
				id: "top",
				label: "Top matches",
				results: [
					{
						id: "r1",
						sender: "Billing",
						subject: "Invoice #1042",
						snippet: "Your invoice for September is ready.",
						date: "9:42",
					},
				],
			},
		],
	},
};
export default meta;

type Story = StoryObj<typeof SearchResults>;

export const MorePages: Story = {
	args: { loadMore: { onClick: () => undefined, loading: false } },
};

export const FetchingMore: Story = {
	args: { loadMore: { onClick: () => undefined, loading: true } },
};

/** A page can hold no match while a later one does. */
export const NothingOnThisPage: Story = {
	args: {
		sections: [],
		loadMore: { onClick: () => undefined, loading: false },
	},
};
