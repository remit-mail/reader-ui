import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppVersion } from "./AppVersion";

const meta: Meta<typeof AppVersion> = {
	title: "Playground/Shipped/Settings/Advanced/AppVersion",
	component: AppVersion,
	parameters: { layout: "padded" },
	args: {
		version: "v0.59.0",
		releaseUrl: "https://github.com/remit-mail/reader/releases/tag/v0.59.0",
		buildTime: "2024-06-12T10:30:00.000Z",
	},
};
export default meta;

type Story = StoryObj<typeof AppVersion>;

export const Default: Story = {};

export const DevBuild: Story = {
	args: { version: "dev", releaseUrl: undefined },
};

export const InAboutSection: Story = {
	render: (args) => (
		<div className="mt-4 max-w-sm border-t border-border pt-4">
			<p className="mb-1 text-dense font-medium text-foreground">About</p>
			<AppVersion {...args} />
		</div>
	),
};
