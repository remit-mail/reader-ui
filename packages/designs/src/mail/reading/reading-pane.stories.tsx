import type { ThreadMessageData } from "@remit/ui";
import {
	type AttachmentDownloadState,
	type AttachmentItem,
	AttachmentList,
	CollapsedMessage,
	ExpandedMessage,
	MessageBodyView,
} from "@remit/ui";
import { Star } from "@remit/ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

const message: ThreadMessageData = {
	fromName: "Jamie Chen",
	fromEmail: "jamie@example.com",
	snippet: "Thanks — I'll circulate the deck this afternoon.",
};

const bodyHtml =
	"<p>Thanks for the summary. I'll circulate the deck this afternoon.</p>";

// A designed newsletter: the fixed 600px table is the kind of markup that
// overflowed a phone before #727.
const newsletterHtml = `<table width="600" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:collapse;">
	<tr><td width="600" style="width:600px;background:#83cd29;padding:24px;font-family:Helvetica,Arial,sans-serif;color:#ffffff;">
		<h1 style="margin:0;font-size:26px;">Node Weekly</h1>
		<p style="margin:4px 0 0;font-size:14px;">Issue 540</p>
	</td></tr>
	<tr><td width="600" style="width:600px;padding:24px;font-family:Georgia,serif;color:#1a1a1a;">
		<h2 style="font-size:18px;color:#111;">Node.js 24 hits LTS</h2>
		<p>The permission model graduated from experimental and the test runner picked up snapshot testing.</p>
		<p><a href="https://example.com/issue/540" style="color:#43853d;">Read the full issue &rarr;</a></p>
	</td></tr>
</table>`;

const meta = {
	title: "Mail/Reading",
	component: ExpandedMessage,
	parameters: { layout: "fullscreen" },
	args: {
		message,
		onHeaderClick: () => undefined,
		body: <MessageBodyView html={bodyHtml} category="personal" allowImages />,
	},
} satisfies Meta<typeof ExpandedMessage>;
export default meta;

type Story = StoryObj<typeof meta>;

/** The chevron beside the sender is the disclosure control, not a picture of
 *  one: press it to put the message away and press the row to bring it back.
 *  Reclaiming the space a long message takes is what a reader aims at it for. */
export const RowDisclosure: Story = {
	tags: ["!dev"],
	render: function RowDisclosureRender(args) {
		const [expanded, setExpanded] = useState(true);
		return (
			<div className="max-w-3xl border border-border">
				{expanded ? (
					<ExpandedMessage {...args} onHeaderClick={() => setExpanded(false)} />
				) : (
					<CollapsedMessage
						message={message}
						onClick={() => setExpanded(true)}
					/>
				)}
			</div>
		);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const collapse = () =>
			canvas.getByRole("button", { name: "Collapse message" });
		await userEvent.click(collapse());
		await expect(canvas.queryByTitle("Email content")).not.toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: /Jamie Chen/ }));
		await expect(collapse()).toBeVisible();
		await expect(canvas.getByTitle("Email content")).toBeVisible();
	},
};

/** The app owns the fetch and hands the row its state back; so does this. */
const ThreadAttachments = () => {
	const [rows, setRows] = useState<AttachmentItem[]>([
		{
			attachmentId: "part-2",
			kind: "file",
			filename: "Q3 board pack.pdf",
			typeLabel: "PDF",
			sizeOctets: 2_411_724,
			download: { status: "idle" },
		},
		{
			attachmentId: "part-3",
			kind: "file",
			filename: "headcount.csv",
			typeLabel: "CSV",
			sizeOctets: 4_180,
			download: { status: "idle" },
		},
	]);

	const setStatus = (attachmentId: string, download: AttachmentDownloadState) =>
		setRows((current) =>
			current.map((row) =>
				row.attachmentId === attachmentId ? { ...row, download } : row,
			),
		);

	return (
		<AttachmentList
			className="mt-4"
			attachments={rows}
			onToggleOpen={() => {}}
			onDownload={(attachmentId) => {
				setStatus(attachmentId, { status: "downloading" });
				setTimeout(() => setStatus(attachmentId, { status: "idle" }), 900);
			}}
		/>
	);
};

/**
 * The expanded row as `MessageCard` composes it when the message carries files
 * (#683): body first, attachment list under it. The indicators row holds no
 * paperclip — the list below is the affordance, and a second paperclip beside
 * the live star button only reads as a control that does nothing.
 */
export const ExpandedRowWithAttachments: Story = {
	args: {
		to: <>to Alex Rivera and 2 others</>,
		indicators: (
			<div className="mt-0.5 flex items-center gap-1">
				<Star className="size-3.5 fill-current text-warning" />
			</div>
		),
		body: (
			<div className="mt-3">
				<MessageBodyView html={bodyHtml} category="personal" allowImages />
				<ThreadAttachments />
			</div>
		),
	},
	render: (args) => (
		<div className="max-w-3xl border border-border">
			<ExpandedMessage {...args} />
		</div>
	),
};

/**
 * The email sits square in the pane: the frame leaves the message gutter on
 * both sides, not just the left.
 *
 * A block box cannot have both a width and two margins — the browser resolves
 * the over-constraint by throwing the right margin away — so a gutter cancel on
 * a `w-full` box moved the mail left and left a strip of app canvas down its
 * right-hand side. Bare mail hides that (it paints the pane's own colour); a
 * newsletter with a ground of its own shows it plainly, which is why this
 * measures a framed message.
 */
const framedBody = (
	<MessageBodyView
		className="mt-3"
		html={newsletterHtml}
		category="newsletter"
		allowImages
	/>
);

const paneGutters = (canvasElement: HTMLElement) => {
	const pane = canvasElement.querySelector<HTMLElement>("[data-pane]");
	const frame = pane?.querySelector<HTMLElement>(".message-body-frame");
	if (!pane || !frame) throw new Error("no framed message body in the pane");
	const paneBox = pane.getBoundingClientRect();
	const frameBox = frame.getBoundingClientRect();
	return {
		left: frameBox.left - paneBox.left,
		right: paneBox.right - frameBox.right,
	};
};

const assertSymmetric = async (canvasElement: HTMLElement) => {
	const { left, right } = paneGutters(canvasElement);
	await expect(Math.abs(left - right)).toBeLessThan(1);
	await expect(Math.abs(left)).toBeLessThan(1);
};

/** A designed newsletter on a desktop reading column. */
export const FramedBodySitsSquareInThePane: Story = {
	args: { body: framedBody },
	render: (args) => (
		<div data-pane className="w-[900px] bg-background">
			<ExpandedMessage {...args} />
		</div>
	),
	play: async ({ canvasElement }) => {
		await assertSymmetric(canvasElement);
	},
};

/** The same at a phone width, where the gutter is half as wide and a lost
 *  right margin is half the pane's breathing room. */
export const FramedBodySitsSquareOnAPhone: Story = {
	tags: ["!dev"],
	args: { body: framedBody },
	render: (args) => (
		<div data-pane className="w-[390px] bg-background">
			<ExpandedMessage {...args} />
		</div>
	),
	play: async ({ canvasElement }) => {
		await assertSymmetric(canvasElement);
	},
};
