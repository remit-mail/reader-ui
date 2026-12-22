import type { Meta, StoryObj } from "@storybook/react";
import { AuthCard } from "./auth-card.js";
import { AuthFooter } from "./auth-footer.js";
import { AuthHero } from "./auth-hero.js";

const meta: Meta<typeof AuthCard> = {
	title: "Design System/Auth/AuthCard",
	component: AuthCard,
	parameters: { layout: "fullscreen" },
};
export default meta;

type Story = StoryObj<typeof AuthCard>;

const SampleForm = () => (
	<div className="rounded-md border border-border bg-card p-7 shadow-lg">
		<div className="space-y-4">
			<div className="space-y-1.5">
				<span className="block text-dense font-medium text-foreground">
					Email
				</span>
				<div className="h-9 rounded-md border border-border bg-card" />
			</div>
			<div className="space-y-1.5">
				<span className="block text-dense font-medium text-foreground">
					Password
				</span>
				<div className="h-9 rounded-md border border-border bg-card" />
			</div>
			<div className="h-9 rounded-md bg-primary" />
		</div>
		<AuthFooter />
	</div>
);

export const Dark: Story = {
	parameters: { theme: "dark" },
	render: () => (
		<AuthCard>
			<AuthHero />
			<SampleForm />
		</AuthCard>
	),
};

export const Light: Story = {
	parameters: { theme: "light" },
	render: () => (
		<AuthCard>
			<AuthHero />
			<SampleForm />
		</AuthCard>
	),
};
