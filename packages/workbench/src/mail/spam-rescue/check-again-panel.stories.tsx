import { type CheckAgainFailure, CheckAgainPanel } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";

const checkAgainFailuresFixture: CheckAgainFailure[] = [
	{
		messageId: "m-1",
		subject: "Subject line",
		code: "RateLimited",
		retryable: true,
	},
	{
		messageId: "m-2",
		subject: "Subject line",
		code: "RateLimited",
		retryable: true,
	},
	{
		messageId: "m-3",
		subject: "Subject line",
		code: "DailyCap",
		retryable: true,
	},
	{
		messageId: "m-4",
		subject: "Subject line",
		code: "NotFound",
		retryable: false,
	},
];

const noop = () => undefined;

const meta = {
	title: "Mail/Spam & rescue",
	component: CheckAgainPanel,
	parameters: { layout: "centered" },
} satisfies Meta<typeof CheckAgainPanel>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Some messages failed; only the retryable ones go back. */
export const PartialFailure: Story = {
	args: {
		state: "PartialFailure",
		checked: 31,
		total: 35,
		failures: checkAgainFailuresFixture,
		reportIssueHref: "https://github.com/remit-mail/reader/issues/new",
		onRetry: noop,
		onClose: noop,
	},
};
