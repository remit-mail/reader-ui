import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, within } from "storybook/test";
import { Archive, Calendar, Inbox, Mail, Pencil, Trash } from "../icons.js";
import { RightPanel } from "./shell/RightPanel.js";
import { Sheet } from "./shell/Sheet.js";
import { TabBar } from "./shell/TabBar.js";
import { ThreeColumn } from "./shell/ThreeColumn.js";
import { Wizard } from "./shell/Wizard.js";
import { Button } from "./ui/button.js";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "./ui/dropdown-menu.js";
import { Empty, EmptyHeader, EmptyTitle } from "./ui/empty.js";
import {
	Popover,
	PopoverContent,
	PopoverHeader,
	PopoverTitle,
	PopoverTrigger,
} from "./ui/popover.js";
import { PullToRefresh } from "./ui/pull-to-refresh.js";
import { SwipeableRow } from "./ui/swipeable-row.js";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "./ui/tooltip.js";
import { useLongPress } from "./ui/use-long-press.js";
import { useSwipeNavigation } from "./ui/use-swipe-navigation.js";

const meta: Meta = { title: "Layout/Fabric shell" };
export default meta;

type Story = StoryObj;

const SUBJECTS = ["Quarterly numbers", "Lunch on Friday", "Your receipt"];
const phone = { globals: { viewport: { value: "mobile" } } } as const;

const ThreeColumnDemo = () => {
	const [open, setOpen] = useState<string | null>(null);
	return (
		<div className="h-dvh">
			<ThreeColumn
				listTitle="Inbox"
				name="story-list"
				defaultListWidth={320}
				minListWidth={240}
				list={
					<ul className="grid gap-0.5 px-2">
						{SUBJECTS.map((subject) => (
							<li key={subject}>
								<button
									type="button"
									aria-current={subject === open ? "true" : undefined}
									onClick={() => setOpen(subject)}
									className="w-full rounded-md px-3 py-2.5 text-left text-sm hover:bg-card/70 aria-[current=true]:bg-card aria-[current=true]:shadow-soft"
								>
									{subject}
								</button>
							</li>
						))}
					</ul>
				}
				item={
					open && (
						<article className="grid gap-3 p-4 desktop:p-8">
							<Button
								variant="ghost"
								size="sm"
								className="justify-self-start desktop:hidden"
								onClick={() => setOpen(null)}
							>
								Inbox
							</Button>
							<h2 className="text-xl font-title">{open}</h2>
						</article>
					)
				}
				empty={
					<Empty className="h-full">
						<EmptyHeader>
							<EmptyTitle>Select a message</EmptyTitle>
						</EmptyHeader>
					</Empty>
				}
			/>
		</div>
	);
};

export const ThreeColumns: Story = { render: () => <ThreeColumnDemo /> };
export const ThreeColumnsPhone: Story = { ...phone, ...ThreeColumns };

export const Panel: Story = {
	render: () => (
		<div className="@container relative h-dvh p-4">
			<p>The page behind the panel.</p>
			<RightPanel title="Sender" onClose={() => {}}>
				<p className="text-sm">In your contacts since March.</p>
			</RightPanel>
		</div>
	),
};
export const PanelPhone: Story = { ...phone, ...Panel };

export const PhoneSheet: Story = {
	...phone,
	render: () => (
		<div className="relative h-dvh p-4">
			<p>The page behind the sheet.</p>
			<Sheet title="Filter" open onClose={() => {}}>
				<p className="px-2 text-sm">Unread only</p>
			</Sheet>
		</div>
	),
};

const WizardDemo = () => {
	const [step, setStep] = useState(0);
	return (
		<div className="flex h-dvh flex-col">
			<Wizard
				title="Add an account"
				steps={[
					{ title: "Address", description: "The address you read mail on." },
					{ title: "Review", description: "Check it, then add the account." },
				]}
				activeStep={step}
				onStepChange={setStep}
				onExit={() => {}}
				finish={{ label: "Add account", onFinish: () => {} }}
			>
				<p className="text-sm">Step {step + 1}</p>
			</Wizard>
		</div>
	);
};

const longStepRows = Array.from(
	{ length: 60 },
	(_, index) => `Row ${index + 1} of a report nobody sized the box for`,
);

const LongStepDemo = () => (
	<div className="flex h-dvh flex-col">
		<Wizard
			title="Import settings"
			steps={[
				{ title: "File", description: "Pick the file to import." },
				{
					title: "Review",
					description: "A step that runs well past the bottom of the screen.",
				},
				{
					title: "Folders",
					description: "Folders the mail server still has to make.",
					blockedReason: "Finish step 2 first.",
				},
			]}
			activeStep={1}
			onStepChange={() => {}}
			actions={
				<>
					<Button variant="secondary">Choose another file</Button>
					<Button>Import 60 changes</Button>
				</>
			}
		>
			<ul className="divide-y divide-border">
				{longStepRows.map((row) => (
					<li key={row} className="py-2 text-sm">
						{row}
					</li>
				))}
			</ul>
		</Wizard>
	</div>
);

/** The rows scroll; the step's own buttons stay on a 1512×827 laptop (#1021). */
export const WizardLongStep: Story = {
	globals: { viewport: { value: "laptopShort" } },
	render: () => <LongStepDemo />,
	play: async ({ canvasElement }) => {
		const button = within(canvasElement).getByRole("button", {
			name: "Import 60 changes",
		});
		await expect(button.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			window.innerHeight,
		);
	},
};
/** The same step on a phone with the address bar and system nav showing. */
export const WizardLongStepPhone: Story = {
	...WizardLongStep,
	globals: { viewport: { value: "mobileShort" } },
};

export const WizardFlow: Story = { render: () => <WizardDemo /> };
export const WizardFlowPhone: Story = { ...phone, ...WizardFlow };

const GesturesDemo = () => {
	const [last, setLast] = useState("Swipe, hold or pull");
	const { longPressProps } = useLongPress({
		onLongPress: () => setLast("Held"),
	});
	const [message, setMessage] = useState(1);
	const { moves, bind } = useSwipeNavigation({
		item: String(message),
		onNext: () => setMessage(message + 1),
		onPrevious: message > 1 ? () => setMessage(message - 1) : undefined,
	});
	return (
		<div className="h-dvh">
			<PullToRefresh onRefresh={async () => setLast("Refreshed")}>
				<div className="grid gap-3 p-4 pb-28">
					<p role="status">{last}</p>
					<SwipeableRow
						leading={{
							label: "Archive",
							icon: Archive,
							onAct: () => setLast("Archived"),
						}}
						trailing={{
							label: "Delete",
							icon: Trash,
							destructive: true,
							onAct: () => setLast("Deleted"),
						}}
					>
						<button
							type="button"
							className="w-full bg-card p-4 text-left"
							{...longPressProps}
						>
							Swipe or hold this row
						</button>
					</SwipeableRow>
					<div {...bind()} className="overflow-hidden">
						<div ref={moves} className="rounded-md bg-card p-8">
							Message {message}. Swipe to the next one
						</div>
					</div>
				</div>
			</PullToRefresh>
			<TabBar
				className="desktop:hidden"
				tabs={[
					{ label: "Mail", icon: Mail, current: true },
					{ label: "Calendar", icon: Calendar },
				]}
				action={{ label: "Compose", icon: Pencil, onClick: () => {} }}
			/>
		</div>
	);
};

export const PhoneGestures: Story = {
	...phone,
	render: () => <GesturesDemo />,
};

export const Menus: Story = {
	render: () => (
		<TooltipProvider>
			<div className="flex gap-3 p-4">
				<DropdownMenu defaultOpen modal={false}>
					<DropdownMenuTrigger render={<Button variant="secondary" />}>
						Actions
					</DropdownMenuTrigger>
					<DropdownMenuContent>
						<DropdownMenuItem>
							<Archive /> Archive
						</DropdownMenuItem>
						<DropdownMenuItem variant="destructive">
							<Trash /> Delete
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
				<Popover>
					<PopoverTrigger render={<Button variant="secondary" />}>
						Labels
					</PopoverTrigger>
					<PopoverContent>
						<PopoverHeader>
							<PopoverTitle>Labels</PopoverTitle>
						</PopoverHeader>
					</PopoverContent>
				</Popover>
				<Tooltip>
					<TooltipTrigger
						render={<Button variant="ghost" size="icon" aria-label="Inbox" />}
					>
						<Inbox />
					</TooltipTrigger>
					<TooltipContent>Inbox</TooltipContent>
				</Tooltip>
			</div>
		</TooltipProvider>
	),
};
