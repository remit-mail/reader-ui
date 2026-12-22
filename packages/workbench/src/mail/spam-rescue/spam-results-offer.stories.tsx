import { SpamResultsOffer } from "@remit/ui";
import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";

/** Frames the offer at the width of the list pane it sits at the top of. */
const listPaneFrame: Decorator = (Story) => (
	<div
		className="overflow-hidden rounded-lg border border-border bg-background"
		style={{ width: 360 }}
	>
		<Story />
	</div>
);

const meta: Meta<typeof SpamResultsOffer> = {
	title: "Mail/Spam & rescue",
	component: SpamResultsOffer,
	parameters: { layout: "centered" },
	decorators: [listPaneFrame],
};
export default meta;

type Story = StoryObj<typeof SpamResultsOffer>;

/**
 * No count came back — a junk folder's count request is still in flight, or the
 * criteria carry a term the server does not count. The offer stands and names
 * no figure, rather than substituting the junk rows this page happens to hold
 * (#313).
 */
export const UncountedResults: Story = {
	args: { count: { kind: "unknown" }, onScopeToSpam: () => {} },
};
