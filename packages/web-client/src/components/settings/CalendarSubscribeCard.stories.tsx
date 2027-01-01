import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import "../../lib/i18n";
import { clearTypedCalendar } from "../../lib/typed-calendar";
import { CalendarSubscribeCard } from "./CalendarSubscribeCard";

/**
 * Settings › Calendars: subscribing to another calendar's read-only iCal
 * address (#1261). The server reads the feed before creating anything, so a
 * refusal means nothing was added.
 */
const meta: Meta<typeof CalendarSubscribeCard> = {
	title: "Settings/Calendars/Subscribe to a calendar",
	component: CalendarSubscribeCard,
	parameters: { layout: "padded" },
	args: {
		isBusy: false,
		error: undefined,
		onSubscribe: fn(),
	},
	beforeEach: clearTypedCalendar,
};
export default meta;

type Story = StoryObj<typeof CalendarSubscribeCard>;

/** Empty: the browser itself points at the field that is missing. */
export const Empty: Story = {
	globals: { viewport: { value: "desktop", isRotated: false } },
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await expect(
			canvas.getByRole("link", { name: "Google Calendar" }),
		).toHaveAttribute("href", "https://calendar.google.com/");
		await userEvent.click(canvas.getByRole("button", { name: "Subscribe" }));
		await expect(canvas.getByLabelText("Calendar address")).toHaveFocus();
		await expect(args.onSubscribe).not.toHaveBeenCalled();
	},
};

/** Filled in and sent. */
export const Filled: Story = {
	play: async ({ canvasElement, args }) => {
		const canvas = within(canvasElement);
		await userEvent.type(
			canvas.getByLabelText("Calendar name"),
			"Harbour rota",
		);
		await userEvent.type(
			canvas.getByLabelText("Calendar address"),
			"webcal://calendar.example/harbour/basic.ics",
		);
		await userEvent.click(canvas.getByRole("button", { name: "Subscribe" }));
		await expect(args.onSubscribe).toHaveBeenCalledWith({
			displayName: "Harbour rota",
			url: "webcal://calendar.example/harbour/basic.ics",
		});
	},
};

/** The feed is being read. */
export const Subscribing: Story = {
	args: { isBusy: true },
};
