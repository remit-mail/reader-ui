import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, userEvent, within } from "storybook/test";
import {
	ALL_MAIL,
	MailAgeField,
	type MailAgeFieldProps,
	mailAgeError,
} from "./mail-age-field.js";

const Editable = ({ value: initial, isNew }: MailAgeFieldProps) => {
	const [value, setValue] = useState(initial);
	return (
		<MailAgeField
			value={value}
			error={mailAgeError(value)}
			isNew={isNew}
			onChange={setValue}
		/>
	);
};

const meta = {
	title: "Design System/Settings/MailAgeField",
	component: MailAgeField,
	parameters: { layout: "padded" },
	args: { value: ALL_MAIL, onChange: () => {} },
	render: (args) => (
		<div className="max-w-sm">
			<Editable {...args} />
		</div>
	),
} satisfies Meta<typeof MailAgeField>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Typing a number chooses the limit. Passing it with the Tab key doesn't. */
export const AllMail: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const all = canvas.getByRole("radio", { name: "Fetch all mail" });
		const months = canvas.getByRole("textbox", { name: "Months" });
		await userEvent.click(all);
		await userEvent.tab();
		await expect(months).toHaveFocus();
		await expect(all).toBeChecked();
		await userEvent.keyboard("6");
		await expect(all).not.toBeChecked();
	},
};

export const Limited: Story = {
	args: { value: { limited: true, months: "12" } },
};

export const NewAccount: Story = {
	args: { value: { limited: true, months: "12" }, isNew: true },
};

export const WrongNumber: Story = {
	args: { value: { limited: true, months: "0" } },
	play: async ({ canvasElement }) => {
		await expect(
			within(canvasElement).getByText("Enter a whole number from 1 to 600."),
		).toBeVisible();
	},
};
