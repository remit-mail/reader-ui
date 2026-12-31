import {
	ComposeLeftBehindAlert,
	ComposeMayMissFilesAlert,
	ComposeOtherTextAlert,
	type ComposeOtherTextReason,
	ComposeQuoteMissingAlert,
	ComposeRefusedFiles,
	ComposeSmtpAlert,
} from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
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

const OtherText = ({ reason }: { reason: ComposeOtherTextReason }) => {
	const [isOpen, setIsOpen] = useState(false);
	return (
		<ComposeOtherTextAlert
			reason={reason}
			fields={[["Subject", "Lunch on Thursday"]]}
			text={"Could we start at ten?\n\nThe room is free until noon."}
			onUse={fn()}
			onKeepMine={reason === "not-saved" ? fn() : undefined}
			onDelete={reason === "not-saved" ? undefined : fn()}
			isOpen={isOpen}
			onOpenChange={setIsOpen}
		/>
	);
};

/** A draft with two texts, in the three ways it can be left with them. */
export const OtherTexts: Story = {
	render: () => (
		<div className="grid gap-2">
			<OtherText reason="not-in-draft" />
			<OtherText reason="not-saved" />
			<OtherText reason="replaced" />
		</div>
	),
	play: async ({ canvas }) => {
		await userEvent.click(
			canvas.getAllByRole("button", { name: "Show other text" })[0],
		);
		await expect(
			canvas.getByRole("region", { name: "Other text" }),
		).toHaveFocus();
	},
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
