import {
	ComposeLeftBehindAlert,
	ComposeMayMissFilesAlert,
	ComposeQuoteMissingAlert,
	ComposeRefusedFiles,
	ComposeSmtpAlert,
} from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";

/**
 * The selected account has no SMTP host. Send stays pressable and explains
 * itself; this says the same thing before the user reaches for it, and carries
 * the way out rather than leaving them to find Settings.
 */
const meta: Meta<typeof ComposeSmtpAlert> = {
	title: "Mail/Compose/Alerts",
	component: ComposeSmtpAlert,
	parameters: { layout: "padded" },
	args: { onConfigure: fn().mockName("onConfigure") },
};
export default meta;

type Story = StoryObj<typeof ComposeSmtpAlert>;

export const NoSmtp: Story = {};

export const NothingToForward: Story = {
	render: () => (
		<ComposeQuoteMissingAlert
			mode="forward"
			reason="attachments-only"
			leftBehind={["pictures from the web"]}
		/>
	),
};

export const PicturesLeftBehind: Story = {
	render: () => <ComposeLeftBehindAlert pictures={["pictures from the web"]} />,
};

export const OlderForward: Story = {
	render: () => <ComposeMayMissFilesAlert />,
};

export const FileRefused: Story = {
	render: () => (
		<ComposeRefusedFiles
			filenames={[
				"minutes-of-the-meeting-about-the-boathouse-and-the-old-mill-final-2.docx",
			]}
			onLeaveOut={fn()}
		/>
	),
};

export const FilesRefused: Story = {
	render: () => (
		<ComposeRefusedFiles
			filenames={["plan.pdf", "budget.xlsx"]}
			onLeaveOut={fn()}
		/>
	),
};

export const NothingToQuote: Story = {
	render: () => (
		<ComposeQuoteMissingAlert mode="reply" reason="attachments-only" />
	),
};

export const TooLargeToForward: Story = {
	render: () => <ComposeQuoteMissingAlert mode="forward" reason="too-large" />,
};

export const TooLargeToQuote: Story = {
	render: () => <ComposeQuoteMissingAlert mode="reply" reason="too-large" />,
};

export const TheWayOutIsReachable: Story = {
	tags: ["!dev"],
	args: { onConfigure: fn() },
	play: async ({ args, canvasElement }) => {
		await userEvent.click(
			within(canvasElement).getByRole("button", { name: /Configure SMTP/ }),
		);
		await expect(args.onConfigure).toHaveBeenCalled();
	},
};
