import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import {
	ACCOUNT_SERVICE_EMPTY_MESSAGE,
	type AccountService,
	AccountServiceChoice,
} from "./account-service-choice.js";
import { Button } from "./ui/button.js";

/**
 * What an account is used for, asked once before the provider's page so that
 * its consent matches the pick (#1178).
 */
const meta: Meta<typeof AccountServiceChoice> = {
	title: "Design System/Settings/AccountServiceChoice",
	component: AccountServiceChoice,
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

type Story = StoryObj<typeof AccountServiceChoice>;

const bothServices: AccountService[] = ["Mail", "Calendar"];

/**
 * Stands in for the host: the refusal appears on a refused Continue, the way
 * the onboarding step raises it, not the moment the set goes empty.
 */
function LiveChoice({
	initial,
	offered = bothServices,
}: {
	initial: AccountService[];
	offered?: AccountService[];
}) {
	const [selected, setSelected] = useState(initial);
	const [refused, setRefused] = useState(false);
	const empty = selected.length === 0;
	return (
		<div className="space-y-3">
			<AccountServiceChoice
				offered={offered}
				selected={selected}
				onChange={setSelected}
				error={refused && empty ? ACCOUNT_SERVICE_EMPTY_MESSAGE : undefined}
			/>
			<Button onClick={() => setRefused(empty)}>Continue</Button>
		</div>
	);
}

/** A provider that has both. Both on is the default a host arrives with. */
export const BothServices: Story = {
	render: () => <LiveChoice initial={bothServices} />,
};

/** A service that does something else at this provider says so itself. */
export const OwnNote: Story = {
	args: {
		offered: bothServices,
		selected: bothServices,
		onChange: () => {},
		notes: { Calendar: "Remit doesn't show Microsoft events yet." },
	},
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByRole("checkbox", { name: "Calendar" }),
		).toHaveAccessibleDescription("Remit doesn't show Microsoft events yet.");
	},
};

/** Calendar only — the Outlook account kept for its calendar and nothing else. */
export const CalendarOnly: Story = {
	render: () => <LiveChoice initial={["Calendar"]} />,
};

/**
 * Neither ticked. Continue says what is wrong instead of going quiet, and its
 * host refuses to submit the empty set.
 */
export const NeitherSelected: Story = {
	render: () => <LiveChoice initial={[]} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(canvas.queryByRole("alert")).toBeNull();
		await userEvent.click(canvas.getByRole("button", { name: "Continue" }));
		await expect(canvas.getByRole("alert")).toHaveTextContent(
			"Tick Mail, Calendar or both.",
		);
	},
};

/**
 * A provider that only has mail. The rows are absent, not a disabled row —
 * the border below is the whole render.
 */
export const MailOnlyProvider: Story = {
	render: () => (
		<>
			<AccountServiceChoice
				offered={["Mail"]}
				selected={["Mail"]}
				onChange={() => {}}
			/>
			<p className="border-t border-border pt-2 text-xs text-faint">
				Nothing above this line: a provider with only mail has nothing to
				choose.
			</p>
		</>
	),
};

/**
 * One service on offer and none picked. There is nothing to tick, so the
 * refusal is the whole render — the host's Continue must not go quiet.
 */
export const MailOnlyProviderRefused: Story = {
	render: () => <LiveChoice initial={[]} offered={["Mail"]} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(canvas.getByRole("button", { name: "Continue" }));
		await expect(canvas.getByRole("alert")).toHaveTextContent(
			"Tick Mail, Calendar or both.",
		);
	},
};
