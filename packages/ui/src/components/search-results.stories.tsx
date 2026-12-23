import type { Meta, StoryObj } from "@storybook/react";
import { SearchResults } from "./search-results.js";
import { Button } from "./ui/button.js";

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

const footer = (
	<Button variant="ghost" size="sm">
		Load more
	</Button>
);

export const WithFooter: Story = { args: { footer } };

/** A page can hold no match while a later one does. */
export const NothingOnThisPage: Story = { args: { sections: [], footer } };

export const Loading: Story = { args: { loading: true } };

/** A search that failed says so, and never that nothing matched. */
export const Failed: Story = {
	args: {
		sections: [],
		failure: { message: "The server is not answering", onRetry: () => {} },
	},
};
