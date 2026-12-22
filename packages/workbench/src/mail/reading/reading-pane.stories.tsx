import type { ThreadData, ThreadMessageData } from "@remit/ui";
import {
	type AttachmentDownloadState,
	type AttachmentItem,
	AttachmentList,
	CollapsedMessage,
	ExpandedMessage,
	MessageBodyView,
	ReadingPane,
} from "@remit/ui";
import { Star } from "@remit/ui/icons";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

const thread: ThreadData = {
	subject: "Q3 planning notes",
	messages: [
		{
			id: "msg-1",
			fromName: "Alex Rivera",
			fromEmail: "alex@example.com",
			toLabel: "you",
			dateLabel: "Yesterday, 14:02",
			snippet: "Here's where we landed after the call…",
			bodyHtml:
				"<p>Here's where we landed after the call. The roadmap stands.</p>",
		},
		{
			id: "msg-2",
			fromName: "Jamie Chen",
			fromEmail: "jamie@example.com",
			toLabel: "Alex Rivera, you",
			dateLabel: "Today, 09:11",
			snippet: "Thanks — I'll circulate the deck this afternoon.",
			bodyHtml:
				"<p>Thanks for the summary. I'll circulate the deck this afternoon and follow up with finance.</p><ul><li>Confirm headcount</li><li>Lock the budget</li></ul>",
			expanded: true,
		},
	],
};

// A designed (framed) newsletter so the Screens story exercises the REAL
// renderer — sanitized + sandboxed iframe, flush layout, in-document overflow —
// rather than a plain inline paragraph (#940). The fixed 600px table is the
// kind of markup that overflowed a phone before #727.
const newsletterThread: ThreadData = {
	subject: "Node Weekly — Issue 540",
	messages: [
		{
			id: "nl-1",
			fromName: "Node Weekly",
			fromEmail: "news@nodeweekly.example",
			toLabel: "you",
			dateLabel: "Today, 08:00",
			snippet: "Node.js 24 hits LTS, and more…",
			framed: true,
			expanded: true,
			bodyHtml: `<table width="600" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:collapse;">
	<tr><td width="600" style="width:600px;background:#83cd29;padding:24px;font-family:Helvetica,Arial,sans-serif;color:#ffffff;">
		<h1 style="margin:0;font-size:26px;">Node Weekly</h1>
		<p style="margin:4px 0 0;font-size:14px;">Issue 540</p>
	</td></tr>
	<tr><td width="600" style="width:600px;padding:24px;font-family:Georgia,serif;color:#1a1a1a;">
		<h2 style="font-size:18px;color:#111;">Node.js 24 hits LTS</h2>
		<p>The permission model graduated from experimental and the test runner picked up snapshot testing.</p>
		<p><a href="https://example.com/issue/540" style="color:#43853d;">Read the full issue &rarr;</a></p>
	</td></tr>
</table>`,
		},
	],
};

const meta: Meta<typeof ReadingPane> = {
	title: "Mail/Reading",
	component: ReadingPane,
	parameters: { layout: "fullscreen" },
	render: (args) => (
		<div className="h-screen border border-border">
			<ReadingPane {...args} />
		</div>
	),
};
export default meta;

type Story = StoryObj<typeof ReadingPane>;

export const WithThread: Story = { args: { thread } };

/** A designed newsletter rendered through the real sanitize → sandboxed-iframe
 *  pipeline — the same rendering the live app shows (#940). It brings its own
 *  background and its own 24px padding and keeps both, undoubled. */
export const Newsletter: Story = { args: { thread: newsletterThread } };

const row: ThreadMessageData = {
	id: "row-1",
	fromName: "Jamie Chen",
	fromEmail: "jamie@example.com",
	toLabel: "Alex Rivera, you",
	dateLabel: "Today, 09:11",
	snippet: "Thanks — I'll circulate the deck this afternoon.",
	bodyHtml:
		"<p>Thanks for the summary. I'll circulate the deck this afternoon.</p>",
};

/** The chevron beside the sender is the disclosure control, not a picture of
 *  one: press it to put the message away and press the row to bring it back.
 *  Reclaiming the space a long message takes is what a reader aims at it for. */
export const RowDisclosure: StoryObj<typeof ExpandedMessage> = {
	tags: ["!dev"],
	render: function RowDisclosureRender() {
		const [expanded, setExpanded] = useState(true);
		return (
			<div className="max-w-3xl border border-border">
				{expanded ? (
					<ExpandedMessage
						message={row}
						onHeaderClick={() => setExpanded(false)}
					/>
				) : (
					<CollapsedMessage message={row} onClick={() => setExpanded(true)} />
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
export const ExpandedRowWithAttachments: StoryObj<typeof ExpandedMessage> = {
	render: () => (
		<div className="max-w-3xl border border-border">
			<ExpandedMessage
				message={row}
				to={<>to Alex Rivera and 2 others</>}
				indicators={
					<div className="mt-0.5 flex items-center gap-1">
						<Star className="size-3.5 fill-current text-warning" />
					</div>
				}
				body={
					<div className="mt-3">
						<MessageBodyView
							html={row.bodyHtml}
							category="personal"
							allowImages
						/>
						<ThreadAttachments />
					</div>
				}
			/>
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
const framedRow: ThreadMessageData = {
	...newsletterThread.messages[0],
	id: "symmetry-1",
};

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
export const FramedBodySitsSquareInThePane: StoryObj<typeof ExpandedMessage> = {
	tags: ["!dev"],
	render: () => (
		<div data-pane className="w-[900px] bg-background">
			<ExpandedMessage message={framedRow} />
		</div>
	),
	play: async ({ canvasElement }) => {
		await assertSymmetric(canvasElement);
	},
};

/** The same at a phone width, where the gutter is half as wide and a lost
 *  right margin is half the pane's breathing room. */
export const FramedBodySitsSquareOnAPhone: StoryObj<typeof ExpandedMessage> = {
	tags: ["!dev"],
	render: () => (
		<div data-pane className="w-[390px] bg-background">
			<ExpandedMessage message={framedRow} />
		</div>
	),
	play: async ({ canvasElement }) => {
		await assertSymmetric(canvasElement);
	},
};
