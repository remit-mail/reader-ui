import type { Meta, StoryObj } from "@storybook/react";
import { expect } from "storybook/test";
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

export const NothingUnderAFilter: Story = {
	args: { sections: [], onClearFilter: () => undefined },
};

export const Loading: Story = { args: { loading: true } };

/** A failed refresh hides the matches it still has, as the list does. */
export const Failed: Story = {
	args: {
		failure: { message: "The server is not answering", onRetry: () => {} },
	},
	play: async ({ canvas }) => {
		await expect(canvas.getByText("Couldn't load messages")).toBeVisible();
		await expect(canvas.queryByText("Top matches")).toBeNull();
	},
};

/** The search has changed, and these matches still answer the one before. */
export const Searching: Story = {
	args: {
		value: "invoices",
		resultsFor: "invoice",
		makeFilter: { onClick: () => undefined, searching: true },
	},
};
