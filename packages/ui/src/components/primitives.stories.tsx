import type { Meta, StoryObj } from "@storybook/react";
import { Mail } from "../icons.js";
import { Avatar } from "./avatar.js";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Card, CardBody, CardHeader, CardTitle } from "./card.js";

const meta: Meta = {
	title: "Primitives/Overview",
};
export default meta;

type Story = StoryObj;

export const Buttons: Story = {
	render: () => (
		<div className="flex flex-wrap items-center gap-3 p-8">
			<Button variant="primary">Primary</Button>
			<Button variant="secondary">Secondary</Button>
			<Button variant="ghost">Ghost</Button>
			<Button variant="danger">Danger</Button>
			<Button variant="primary" size="sm" icon={<Mail className="size-3.5" />}>
				Compose
			</Button>
			<Button variant="primary" disabled>
				Disabled
			</Button>
			<Button
				variant="ghost"
				size="touch"
				icon={<Mail className="size-4" />}
				aria-label="Touch-sized icon button"
			/>
		</div>
	),
};

export const Badges: Story = {
	render: () => (
		<div className="flex flex-wrap items-center gap-3 p-8">
			<Badge tone="neutral">newsletter</Badge>
			<Badge tone="accent">personal</Badge>
			<Badge tone="positive" dot>
				Known sender
			</Badge>
			<Badge tone="warning">social</Badge>
			<Badge tone="danger">spam</Badge>
		</div>
	),
};

export const Avatars: Story = {
	render: () => (
		<div className="flex items-center gap-4 p-8">
			<Avatar name="Alice Tan" size="sm" />
			<Avatar name="Priya Natarajan" size="md" />
			<Avatar name="Marcus Webb" size="lg" />
			<Avatar name="Remit CI" email="ci@remit.example" size="md" />
		</div>
	),
};

export const Cards: Story = {
	render: () => (
		<div className="max-w-md p-8">
			<Card raised>
				<CardHeader>
					<CardTitle>Card title</CardTitle>
				</CardHeader>
				<CardBody>
					Hairline border, minimal shadow. Surfaces and text are fully
					token-driven so this flips cleanly between light and dark.
				</CardBody>
			</Card>
		</div>
	),
};
