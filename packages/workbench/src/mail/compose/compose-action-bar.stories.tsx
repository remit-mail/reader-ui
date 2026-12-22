import { ComposeActionBar } from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

/**
 * Send, Discard, and what the draft is doing. Send is never greyed out and
 * never silent: a state that cannot send carries the sentence that says why,
 * and the press reports it.
 */
const meta: Meta<typeof ComposeActionBar> = {
	title: "Mail/Compose/Parts",
	component: ComposeActionBar,
	parameters: { layout: "padded" },
	args: {
		send: { status: "ready" },
		onSend: fn(),
		onBlocked: fn(),
		onDiscard: fn(),
		save: { status: "idle" },
	},
};
export default meta;

type Story = StoryObj<typeof ComposeActionBar>;

/**
 * Nothing has been written to the server yet and nothing will be until the
 * draft has a To address to be created against. Silence here was the worst of
 * both: the text was not being kept, and the composer looked exactly like one
 * that had nothing to keep. The sentence names To rather than "a recipient",
 * which a message addressed only in Cc already has.
 */
export const NotSavedYet: Story = {
	name: "Unsaved — the draft has no To address yet",
	args: {
		send: { status: "blocked", reason: "Add a To address before sending." },
		save: {
			status: "unsaved",
			reason: "Not saved — add a To address to keep this draft.",
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("status")).toHaveTextContent(
			"Not saved — add a To address to keep this draft.",
		);
	},
};

/**
 * Send is never greyed out. Pressing it with nobody to send to reports the
 * reason where the app would raise its banner — a control that swallowed the
 * press would be the dead button this bar exists to avoid.
 */
export const NoRecipient: Story = {
	tags: ["!dev"],
	name: "Blocked — nobody to send to",
	args: {
		send: { status: "blocked", reason: "Add a To address before sending." },
	},
	render: (args) => {
		const [reason, setReason] = useState<string>();
		return (
			<div className="space-y-2">
				{reason && (
					<div
						role="alert"
						data-testid="compose-unavailable"
						className="rounded-md tint [--c:var(--fabric-bad)] px-3 py-2 text-dense"
					>
						{reason}
					</div>
				)}
				<ComposeActionBar
					{...args}
					onBlocked={(next) => {
						args.onBlocked(next);
						setReason(next);
					}}
				/>
			</div>
		);
	},
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Send" }));
		await expect(canvas.getByTestId("compose-unavailable")).toHaveTextContent(
			"Add a To address before sending.",
		);
		await expect(args.onSend).not.toHaveBeenCalled();
	},
};

/**
 * The paperclip opens the file picker, and every file picked is handed on in
 * one call — several files are one gesture, not one each.
 */
export const AttachFiles: Story = {
	tags: ["!dev"],
	name: "Attach — pick one or more files",
	args: { onAttach: fn() },
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			canvas.getByRole("button", { name: "Attach files" }),
		).toBeInTheDocument();
		const report = new File(["%PDF-1.4"], "report.pdf", {
			type: "application/pdf",
		});
		const notes = new File(["notes"], "notes.txt", { type: "text/plain" });
		await userEvent.upload(canvas.getByTestId("compose-attach-input"), [
			report,
			notes,
		]);
		await expect(args.onAttach).toHaveBeenCalledWith([report, notes]);
	},
};

export const MailOff: Story = {
	tags: ["!dev"],
	name: "Blocked — mail is off for this account",
	args: {
		send: {
			status: "blocked",
			reason:
				"Mail is turned off for this account, so it cannot send. Turn Mail back on for this account in Settings to send from it.",
		},
	},
	play: async ({ args, canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Send" }));
		await expect(args.onBlocked).toHaveBeenCalledWith(
			"Mail is turned off for this account, so it cannot send. Turn Mail back on for this account in Settings to send from it.",
		);
		await expect(args.onSend).not.toHaveBeenCalled();
	},
};
