import {
	type AddressEntry,
	ComposeAddressField,
	ComposeHeader,
	ComposeSubjectField,
	composeHeaderSummary,
} from "@remit/ui";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";

const FromRow = ({ email }: { email: string }) => (
	<div className="flex items-start gap-2">
		{/* biome-ignore lint/a11y/noLabelWithoutControl: decorative label for a read-only value, not a form control */}
		<label className="text-dense text-muted-foreground shrink-0 w-12 pt-1.5">
			From:
		</label>
		<div className="text-dense py-1.5">{email}</div>
	</div>
);

/**
 * Who the message is going to and what it is about. Cc and Bcc are not there
 * until they are asked for — the common message has one recipient line, and
 * three empty ones push the writing surface off a phone.
 */
const meta: Meta<typeof ComposeHeader> = {
	title: "Mail/Compose/Parts",
	component: ComposeHeader,
	parameters: { layout: "padded" },
};
export default meta;

type Story = StoryObj<typeof ComposeHeader>;

const Harness = ({
	initialTo = [],
	initialCc,
	initialBcc,
	initialSubject = "",
	collapsed = false,
	summaryFrom,
}: {
	initialTo?: AddressEntry[];
	initialCc?: AddressEntry[];
	initialBcc?: AddressEntry[];
	initialSubject?: string;
	collapsed?: boolean;
	summaryFrom?: string;
}) => {
	const [to, setTo] = useState(initialTo);
	const [cc, setCc] = useState(initialCc ?? []);
	const [bcc, setBcc] = useState(initialBcc ?? []);
	const [showCc, setShowCc] = useState(initialCc !== undefined);
	const [showBcc, setShowBcc] = useState(initialBcc !== undefined);
	const [subject, setSubject] = useState(initialSubject);
	const [isCollapsed, setIsCollapsed] = useState(collapsed);

	return (
		<div className="w-[560px] border border-border bg-card">
			<ComposeHeader
				collapsed={isCollapsed}
				onExpand={() => setIsCollapsed(false)}
				summary={composeHeaderSummary({ to, cc, bcc, subject })}
				summaryFrom={summaryFrom}
				from={<FromRow email="alice@northwind.example" />}
				to={
					<ComposeAddressField
						label="To"
						addresses={to}
						onChange={setTo}
						placeholder="Recipients"
					/>
				}
				cc={
					showCc ? (
						<ComposeAddressField label="Cc" addresses={cc} onChange={setCc} />
					) : undefined
				}
				bcc={
					showBcc ? (
						<ComposeAddressField
							label="Bcc"
							addresses={bcc}
							onChange={setBcc}
						/>
					) : undefined
				}
				subject={<ComposeSubjectField value={subject} onChange={setSubject} />}
				onShowCc={() => setShowCc(true)}
				onShowBcc={() => setShowBcc(true)}
			/>
		</div>
	);
};

export const CcAndBccRevealed: Story = {
	render: () => (
		<Harness
			initialTo={[{ email: "ada@northwind.example", displayName: "Ada" }]}
			initialCc={[{ email: "grace@northwind.example" }]}
			initialBcc={[]}
			initialSubject="Re: Q3 planning"
		/>
	),
};

/**
 * The collapsed line is the way back. Pressing it puts the recipient rows
 * back — with the keyboard up it is the only route to Cc, Bcc and the subject,
 * and a bar that looks pressable and is not reads as a broken app.
 */
export const CollapsedExpandsOnPress: Story = {
	tags: ["!dev"],
	render: () => (
		<Harness
			collapsed
			initialTo={[
				{ email: "ada@northwind.example", displayName: "Ada Fennimore" },
			]}
			initialSubject="Re: Q3 planning"
			summaryFrom="alice@northwind.example"
		/>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			canvas.getByRole("button", { name: /Show recipients and subject/ }),
		);
		await expect(canvas.getByLabelText("To:")).toBeVisible();
	},
};

export const RevealingCcLeavesBccOnOffer: Story = {
	tags: ["!dev"],
	render: () => <Harness />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.queryByLabelText("Cc:")).not.toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "Cc" }));
		await expect(canvas.getByLabelText("Cc:")).toBeVisible();
		await expect(canvas.queryByLabelText("Bcc:")).not.toBeInTheDocument();
		await userEvent.click(canvas.getByRole("button", { name: "Bcc" }));
		await expect(canvas.getByLabelText("Bcc:")).toBeVisible();
	},
};
