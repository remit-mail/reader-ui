import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";
import { getPresetById } from "../../lib/provider-presets";
import { StepServers } from "./OnboardingWizard";

const gmail = getPresetById("gmail");
if (!gmail) throw new Error("the gmail preset is missing");

const meta: Meta<typeof StepServers> = {
	title: "Playground/Shipped/Onboarding/Servers",
	component: StepServers,
	parameters: { layout: "fullscreen" },
	decorators: [
		(Story) => (
			<div className="flex h-dvh flex-col bg-background font-sans text-foreground">
				<Story />
			</div>
		),
	],
	args: {
		flow: {
			title: "Add an account",
			steps: [{ title: "Servers", description: "Where the mail lives." }],
			activeStep: 0,
			onStepChange: () => {},
			onExit: () => {},
		},
		email: "alice@gmail.com",
		imapConfig: gmail.imap,
		smtpConfig: gmail.smtp,
		discovered: true,
		onContinue: () => {},
		onBack: () => {},
		onChange: () => {},
	},
};
export default meta;

type Story = StoryObj<typeof StepServers>;

export const GmailPreset: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByLabelText("Provider")).toHaveTextContent("Gmail");
		await expect(canvas.getByDisplayValue("imap.gmail.com")).toHaveAttribute(
			"readonly",
		);
		await expect(canvas.getByDisplayValue("smtp.gmail.com")).toHaveAttribute(
			"readonly",
		);
		for (const security of canvas.getAllByLabelText("Security")) {
			await expect(security).toBeDisabled();
		}
		await expect(canvas.getByText(/2-Step Verification/)).toBeVisible();
		await expect(
			canvas.getByRole("link", { name: "Get an app password" }),
		).toHaveAttribute("href", gmail.passwordHelp.url);
	},
};

/** Enter opens the provider's list and Escape closes it; neither moves the step. */
export const ProviderByKeyboard: Story = {
	tags: ["!dev"],
	args: { onContinue: fn(), onBack: fn() },
	play: async ({ args, canvasElement }) => {
		within(canvasElement).getByLabelText("Provider").focus();
		await userEvent.keyboard("{Enter}");
		await expect(
			await screen.findByRole("option", { name: /Gmail/ }),
		).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await waitFor(() =>
			expect(screen.queryByRole("option", { name: /Gmail/ })).toBeNull(),
		);
		await expect(args.onContinue).not.toHaveBeenCalled();
		await expect(args.onBack).not.toHaveBeenCalled();
	},
};

export const GmailPresetPhone: Story = {
	globals: { viewport: { value: "mobile" } },
};
