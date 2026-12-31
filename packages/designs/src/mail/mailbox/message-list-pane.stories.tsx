import { MessageListPane } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";

const meta = {
	title: "Mail/Mailbox",
	component: MessageListPane,
	parameters: { layout: "centered" },
	decorators: [
		(Story) => (
			<div className="h-screen w-96 overflow-hidden border border-border">
				<Story />
			</div>
		),
	],
} satisfies Meta<typeof MessageListPane>;
export default meta;

/** Fail-loud error state — the specific failure detail is surfaced under the
 *  headline (not a bare "something went wrong"), with a way back (Retry) and a
 *  place for the failure to go (Report a problem). */
export const ErrorState: StoryObj<typeof meta> = {
	args: {
		isDesktop: true,
		selectionBar: null,
		listBody: null,
		listState: "error",
		errorMessage: "Request timed out while loading this mailbox.",
		onRetry: () => undefined,
		onReportError: () => undefined,
	},
	// The shortcuts stay at the bottom of the pane, whatever stands over them.
	play: async ({ canvasElement }) => {
		const hints = canvasElement.querySelector("section footer");
		if (!hints) throw new Error("The shortcuts are gone");
		await expect(hints.getBoundingClientRect().bottom).toBe(
			hints.closest("section")?.getBoundingClientRect().bottom,
		);
	},
};
