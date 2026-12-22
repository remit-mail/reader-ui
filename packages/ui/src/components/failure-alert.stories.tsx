import type { Meta, StoryObj } from "@storybook/react-vite";
import { FailureAlert } from "./failure-alert.js";
import { Button } from "./ui/button.js";

/**
 * A failure in the place it happened: a pane, a settings section, a form. The
 * page-wide counterpart is `PageBanner`.
 */
const meta = {
	title: "Design System/Feedback/FailureAlert",
	component: FailureAlert,
	parameters: { layout: "padded" },
	decorators: [
		(Story) => (
			<div className="max-w-md">
				<Story />
			</div>
		),
	],
	args: {
		title: "The daily limit was not saved",
		error: new Error("The server answered 500 Internal Server Error."),
	},
} satisfies Meta<typeof FailureAlert>;
export default meta;

type Story = StoryObj<typeof meta>;

const REPORT_URL = "https://github.com/remit-mail/reader/issues/new";

/** A failure the reader can retry or report. */
export const Default: Story = {
	args: { onRetry: () => undefined, reportHref: REPORT_URL },
};

export const Dark: Story = { ...Default, parameters: { theme: "dark" } };

/** A refusal that says it all in one sentence, with nothing to retry. */
export const TitleOnly: Story = { args: { error: undefined } };

/** A way out of its own beside Retry, and a close button. */
export const WithActionAndDismiss: Story = {
	args: {
		onRetry: () => undefined,
		onDismiss: () => undefined,
		children: (
			<Button size="sm" variant="secondary">
				Fix the base URL
			</Button>
		),
	},
};

/** An error with no spaces to break at stays inside the box. */
export const LongUnbrokenError: Story = {
	args: { error: `ECONNREFUSED/${"0123456789".repeat(12)}` },
};
