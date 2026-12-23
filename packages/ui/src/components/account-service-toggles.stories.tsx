import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import type { AccountService } from "./account-service-choice.js";
import {
	type AccountServiceIntent,
	AccountServiceToggles,
} from "./account-service-toggles.js";
import { Button } from "./ui/button.js";

/**
 * What an account is used for, on its settings screen (#1179). The switch asks;
 * the host confirms and commits.
 */
const meta: Meta<typeof AccountServiceToggles> = {
	title: "Playground/Shipped/Settings/Accounts/AccountServiceToggles",
	component: AccountServiceToggles,
	parameters: { layout: "padded" },
	decorators: [
		(Story) => (
			<div className="mx-auto max-w-sm rounded-xl border border-border bg-card p-4">
				<Story />
			</div>
		),
	],
};
export default meta;

type Story = StoryObj<typeof AccountServiceToggles>;

const bothServices: AccountService[] = ["Mail", "Calendar"];

/**
 * Stands in for the host that owns the change: the switch reports the ask and
 * nothing moves until the host answers it, which is what these stories show.
 */
function Toggles({
	enabled,
	consented = bothServices,
	offered = bothServices,
	onRequestChange = () => {},
}: {
	enabled: AccountService[];
	consented?: AccountService[];
	offered?: AccountService[];
	onRequestChange?: (
		service: AccountService,
		intent: AccountServiceIntent,
	) => void;
}) {
	return (
		<AccountServiceToggles
			providerName="Google"
			offered={offered}
			enabled={enabled}
			consented={consented}
			onRequestChange={onRequestChange}
		/>
	);
}

/** Both services on: the state a new account starts in. */
export const BothOn: Story = {
	render: () => <Toggles enabled={bothServices} />,
};

/**
 * Mail off. The switch is the only thing that changed — the account keeps its
 * place and its stored mail, which the other surfaces say for themselves.
 */
export const MailOff: Story = {
	render: () => <Toggles enabled={["Calendar"]} />,
};

/**
 * The provider doesn't share the calendar yet. That takes a sign-in, so there is
 * a button and no switch.
 */
export const CalendarNeedsConsent: Story = {
	render: () => <Toggles enabled={["Mail"]} consented={["Mail"]} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			canvas.getByRole("button", { name: "Add Google Calendar" }),
		).toBeVisible();
		await expect(canvas.queryByRole("switch", { name: "Calendar" })).toBeNull();
	},
};

const microsoft = {
	providerName: "Microsoft",
	offered: bothServices,
	notes: { Calendar: "Remit doesn't show Microsoft events yet." },
	onRequestChange: () => {},
};

/**
 * A service that does something else at this provider says so itself: while it
 * is on, while it is off, and before it is added.
 */
export const OwnNote: Story = {
	render: () => (
		<div className="space-y-6">
			<AccountServiceToggles
				{...microsoft}
				enabled={bothServices}
				consented={bothServices}
			/>
			<AccountServiceToggles
				{...microsoft}
				enabled={["Mail"]}
				consented={bothServices}
			/>
			<AccountServiceToggles
				{...microsoft}
				enabled={["Mail"]}
				consented={["Mail"]}
			/>
		</div>
	),
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getAllByText(
				"Remit doesn't show Microsoft events yet.",
			),
		).toHaveLength(3);
	},
};

/**
 * Pressing a running service asks to switch it off. Nothing moves on screen:
 * the host raises the confirmation and owns the change.
 */
export const AsksBeforeItMoves: Story = {
	render: () => <Toggles enabled={bothServices} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const mail = canvas.getByRole("switch", { name: "Mail" });
		await userEvent.click(mail);
		await expect(mail).toBeChecked();
	},
};

/**
 * An IMAP account. It has mail and nothing else, so there is nothing to
 * switch — the border below is the whole render.
 */
export const ImapAccount: Story = {
	render: () => (
		<>
			<AccountServiceToggles
				providerName="Fastmail"
				offered={["Mail"]}
				enabled={["Mail"]}
				consented={["Mail"]}
				onRequestChange={() => {}}
			/>
			<p className="border-t border-border pt-2 text-xs text-faint">
				This account connects over IMAP, which carries mail and nothing else.
				There is nothing to switch.
			</p>
		</>
	),
};

/** What a person can do with a calendar that is on sits under it. */
export const WithCalendarActions: Story = {
	render: () => (
		<AccountServiceToggles
			providerName="Google"
			offered={bothServices}
			enabled={bothServices}
			consented={bothServices}
			calendarActions={
				<Button variant="secondary" className="mt-2">
					Choose calendars
				</Button>
			}
			onRequestChange={() => {}}
		/>
	),
};

/** A change is in flight: neither switch takes a press until it lands. */
export const Saving: Story = {
	render: () => (
		<AccountServiceToggles
			providerName="Google"
			offered={bothServices}
			enabled={bothServices}
			consented={bothServices}
			disabled
			onRequestChange={() => {}}
		/>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.getByRole("switch", { name: "Mail" })).toHaveAttribute(
			"aria-disabled",
			"true",
		);
	},
};
