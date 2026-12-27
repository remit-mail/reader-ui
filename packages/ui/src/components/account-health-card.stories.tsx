import type { Meta, StoryObj } from "@storybook/react-vite";
import { Trash } from "../icons.js";
import { AccountServiceToggles } from "./account-service-toggles.js";
import { RowActions } from "./row-actions.js";
import { AccountHealthCard } from "./settings-screen.js";

const remove = {
	label: "Remove account",
	iconOnly: true,
	icon: <Trash className="size-3.5" />,
	onClick: () => undefined,
};

const manage = (
	<RowActions
		actions={[{ label: "Manage", onClick: () => undefined }]}
		destructive={remove}
	/>
);

const meta = {
	title: "Design System/Settings/AccountHealthCard",
	component: AccountHealthCard,
	parameters: { layout: "padded" },
	args: {
		label: "Personal",
		email: "alice.tan@gmail.example",
		connector: "Gmail",
		checkedLabel: "checked 2 minutes ago",
		trailing: manage,
	},
} satisfies Meta<typeof AccountHealthCard>;
export default meta;

type Story = StoryObj<typeof meta>;

/** An account that works says when it was checked, and has no mark. */
export const Works: Story = {};

export const Muted: Story = { args: { muted: true } };

export const WithError: Story = {
	args: { errorDetail: "AUTHENTICATIONFAILED: Invalid credentials" },
};

export const LongAddress: Story = {
	args: { email: "alice.tan.with.a.long.name@department.northwind.example" },
};

/** What belongs to this account alone stands in its own card. */
export const WithSwitches: Story = {
	args: {
		connector: "Google",
		children: (
			<AccountServiceToggles
				providerName="Google"
				offered={["Mail", "Calendar"]}
				enabled={["Mail", "Calendar"]}
				consented={["Mail", "Calendar"]}
				onRequestChange={() => undefined}
			/>
		),
	},
};

export const OneButton: Story = {
	args: {
		connector: "Google Calendar",
		trailing: <RowActions destructive={remove} />,
	},
};
