import type { Meta, StoryObj } from "@storybook/react-vite";
import { CircleAlert, Inbox, Mail, Search } from "../icons.js";
import { Badge } from "./reui/badge.js";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert.js";
import { Avatar, AvatarFallback } from "./ui/avatar.js";
import { Button } from "./ui/button.js";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "./ui/card.js";
import { Checkbox } from "./ui/checkbox.js";
import {
	Combobox,
	ComboboxContent,
	ComboboxEmpty,
	ComboboxInput,
	ComboboxItem,
	ComboboxList,
} from "./ui/combobox.js";
import { ConfirmAction } from "./ui/confirm-action.js";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "./ui/empty.js";
import {
	Field,
	FieldDescription,
	FieldError,
	FieldGroup,
	FieldLabel,
} from "./ui/field.js";
import { Input } from "./ui/input.js";
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
} from "./ui/input-group.js";
import { Kbd } from "./ui/kbd.js";
import { PasswordInput } from "./ui/password-input.js";
import { Progress, ProgressLabel, ProgressValue } from "./ui/progress.js";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "./ui/select.js";
import { Spinner } from "./ui/spinner.js";
import { Switch } from "./ui/switch.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs.js";
import { Textarea } from "./ui/textarea.js";

const meta: Meta = { title: "Primitives/Fabric controls" };
export default meta;

type Story = StoryObj;

const FOLDERS = ["Inbox", "Archive", "Receipts", "Travel"];

export const Buttons: Story = {
	render: () => (
		<div className="flex flex-wrap items-center gap-3 p-4">
			<Button>
				<Mail /> New message
			</Button>
			<Button variant="secondary">Secondary</Button>
			<Button variant="outline">Outline</Button>
			<Button variant="ghost">Ghost</Button>
			<Button variant="destructive">Delete</Button>
			<Button disabled>
				<Spinner /> Sending
			</Button>
			<Button variant="ghost" size="icon" aria-label="Search">
				<Search />
			</Button>
		</div>
	),
};

export const BadgesAndSmallParts: Story = {
	render: () => (
		<div className="flex flex-wrap items-center gap-3 p-4">
			<Badge>12</Badge>
			<Badge variant="secondary">Newsletter</Badge>
			<Badge variant="success-light">Known sender</Badge>
			<Badge variant="warning-light">Unverified</Badge>
			<Badge variant="destructive-light">Spam</Badge>
			<Kbd>J</Kbd>
			<Avatar>
				<AvatarFallback>AB</AvatarFallback>
			</Avatar>
			<Progress value={60} className="w-60">
				<ProgressLabel>Syncing</ProgressLabel>
				<ProgressValue />
			</Progress>
		</div>
	),
};

export const FormFields: Story = {
	render: () => (
		<FieldGroup className="max-w-md p-4">
			<Field>
				<FieldLabel htmlFor="fabric-name">Name</FieldLabel>
				<FieldDescription>Shown on the messages you send.</FieldDescription>
				<Input id="fabric-name" />
			</Field>
			<Field data-invalid>
				<FieldLabel htmlFor="fabric-password">Password</FieldLabel>
				<PasswordInput id="fabric-password" aria-invalid />
				<FieldError>Enter at least 12 characters.</FieldError>
			</Field>
			<Field>
				<FieldLabel htmlFor="fabric-search">Search</FieldLabel>
				<InputGroup>
					<InputGroupAddon>
						<Search />
					</InputGroupAddon>
					<InputGroupInput id="fabric-search" placeholder="Search mail" />
				</InputGroup>
			</Field>
			<Field>
				<FieldLabel htmlFor="fabric-select">Default folder</FieldLabel>
				<Select defaultValue="Inbox">
					<SelectTrigger id="fabric-select" className="w-full">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{FOLDERS.map((folder) => (
							<SelectItem key={folder} value={folder}>
								{folder}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</Field>
			<Field>
				<FieldLabel htmlFor="fabric-combobox">Move to</FieldLabel>
				<Combobox items={FOLDERS}>
					<ComboboxInput id="fabric-combobox" placeholder="Find a folder" />
					<ComboboxContent>
						<ComboboxEmpty>No folder matches.</ComboboxEmpty>
						<ComboboxList>
							{(folder: string) => (
								<ComboboxItem key={folder} value={folder}>
									{folder}
								</ComboboxItem>
							)}
						</ComboboxList>
					</ComboboxContent>
				</Combobox>
			</Field>
			<Field>
				<FieldLabel htmlFor="fabric-signature">Signature</FieldLabel>
				<Textarea id="fabric-signature" />
			</Field>
			<Field orientation="horizontal">
				<Checkbox id="fabric-checkbox" defaultChecked />
				<FieldLabel htmlFor="fabric-checkbox">Keep a copy</FieldLabel>
			</Field>
			<Field orientation="horizontal">
				<Checkbox id="fabric-checkbox-mixed" indeterminate />
				<FieldLabel htmlFor="fabric-checkbox-mixed">Some folders</FieldLabel>
			</Field>
			<Field orientation="horizontal">
				<Switch id="fabric-switch" defaultChecked />
				<FieldLabel htmlFor="fabric-switch">Load images</FieldLabel>
			</Field>
		</FieldGroup>
	),
};

export const TabsAndCard: Story = {
	render: () => (
		<Tabs defaultValue="week" className="max-w-md p-4">
			<TabsList>
				<TabsTrigger value="day">Day</TabsTrigger>
				<TabsTrigger value="week">Week</TabsTrigger>
			</TabsList>
			<TabsContent value="day">Day</TabsContent>
			<TabsContent value="week">
				<Card>
					<CardHeader>
						<CardTitle>This week</CardTitle>
						<CardDescription>Three events on two days.</CardDescription>
					</CardHeader>
					<CardContent>Nothing overlaps.</CardContent>
				</Card>
			</TabsContent>
		</Tabs>
	),
};

export const AlertAndEmpty: Story = {
	render: () => (
		<div className="grid max-w-xl gap-6 p-4">
			<Alert variant="destructive">
				<CircleAlert />
				<AlertTitle>The folder did not load</AlertTitle>
				<AlertDescription>
					The server did not answer. Try again in a minute.
				</AlertDescription>
			</Alert>
			<Empty>
				<EmptyHeader>
					<EmptyMedia variant="icon">
						<Inbox />
					</EmptyMedia>
					<EmptyTitle>No messages</EmptyTitle>
					<EmptyDescription>New mail shows up here.</EmptyDescription>
				</EmptyHeader>
			</Empty>
		</div>
	),
};

export const Confirm: Story = {
	render: () => (
		<div className="grid p-4">
			<ConfirmAction
				label="Delete folder"
				description="This deletes the folder and every message in it."
				confirmText="Receipts"
				confirmLabel="Delete Receipts"
				destructive
				onConfirm={() => {}}
			/>
		</div>
	),
	play: async ({ canvasElement }) => {
		canvasElement.querySelector("button")?.click();
	},
};
