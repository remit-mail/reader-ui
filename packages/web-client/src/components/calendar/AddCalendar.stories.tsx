import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import {
	calendarStoryData,
	calendars,
	feedEvents,
	STORY_WEEK,
	subscribedCalendar,
	WORK_CALENDAR,
} from "../../mocks/story-frame/calendar-story-fixtures";
import {
	type MailHandlerOptions,
	mailHandlers,
} from "../../mocks/story-frame/mail-handlers";
import { mailWorld } from "../../mocks/story-frame/mail-world";

const club = subscribedCalendar(
	{ displayName: "Rowing club", urlSegment: "club", color: "Cal3" },
	99,
);

/** Only the calendar every account starts with, and nothing in it. */
const none = mailWorld({ calendars, feedEvents });
const some = mailWorld({
	...calendarStoryData,
	calendars: [...calendars, club],
	feedEvents,
});

const api = (world: typeof none, options?: MailHandlerOptions) => ({
	msw: { handlers: mailHandlers(world, options) },
});

/**
 * Adding a calendar from the calendar itself. Type any web address and a name
 * in the form, and the calendar appears with its events.
 */
const meta = {
	title: "Playground/Shipped/Calendar/Add calendar",
	component: AppStory,
	args: { url: STORY_WEEK },
	parameters: { layout: "fullscreen", ...api(some) },
	globals: { viewport: { value: "desktop", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const phone = { viewport: { value: "mobile", isRotated: false } };
const page = () => within(document.body);

const openForm = async () => {
	await userEvent.click(
		await page().findByRole("button", { name: "Add calendar" }),
	);
	return within(await page().findByRole("dialog", { name: "Add calendar" }));
};

const subscribe = async () => {
	const form = await openForm();
	await userEvent.type(
		form.getByLabelText("Calendar address"),
		"https://calendar.example/family/basic.ics",
	);
	await userEvent.type(form.getByLabelText("Calendar name"), "Family");
	await userEvent.click(form.getByRole("button", { name: "Subscribe" }));
	return form;
};

const expectFormGone = () =>
	waitFor(() =>
		expect(page().queryByRole("dialog", { name: "Add calendar" })).toBeNull(),
	);

const expectRefusal = async () => {
	const form = await subscribe();
	const alert = await form.findByRole("alert");
	await expect(alert).toHaveTextContent("The calendar was not added.");
	await expect(alert).toHaveTextContent("HTTP 404");
	await expect(form.getByLabelText("Calendar name")).toHaveValue("Family");
	alert.scrollIntoView({ block: "center" });
};

export const NoCalendars: Story = {
	name: "No calendar added yet",
	parameters: api(none),
};

export const WithCalendars: Story = { name: "With calendars" };

/** Reading the address can take a while, and the form waits for it. */
export const Reading: Story = {
	name: "Reading the address",
	parameters: api(some, { subscribe: "holds" }),
	play: async () => {
		const form = await subscribe();
		await expect(
			await form.findByRole("button", { name: "Subscribing…" }),
		).toBeDisabled();
	},
};

/** The address can't be read. What was typed stays, to correct it. */
export const Refused: Story = {
	parameters: api(some, { subscribe: "refused" }),
	play: expectRefusal,
};

/**
 * Not an address the server takes. Its answer repeats what was typed, which is
 * the password to a calendar, so the form uses words of its own.
 */
export const WrongAddress: Story = {
	name: "Wrong address",
	parameters: api(some, { subscribe: "invalid" }),
	play: async () => {
		const alert = await (await subscribe()).findByRole("alert");
		await expect(alert).toHaveTextContent("Copy the whole address again.");
		await expect(alert).not.toHaveTextContent("calendar.example");
		alert.scrollIntoView({ block: "center" });
	},
};

export const Loading: Story = {
	name: "Calendars loading",
	parameters: api(some, { calendars: "holds" }),
};

export const ListFailed: Story = {
	name: "Calendars couldn't load",
	parameters: api(some, { calendars: "fails" }),
	play: async () => {
		await expect(
			await page().findByText("Couldn't load your calendars"),
		).toBeVisible();
		await expect(page().getAllByRole("alert")).toHaveLength(1);
	},
};

export const PhoneNoCalendars: Story = {
	...NoCalendars,
	name: "Phone, no calendar added yet",
	globals: phone,
};

export const PhoneWithCalendars: Story = {
	name: "Phone, with calendars",
	globals: phone,
};

export const PhoneReading: Story = {
	...Reading,
	name: "Phone, reading the address",
	globals: phone,
};

export const PhoneRefused: Story = {
	...Refused,
	name: "Phone, refused",
	globals: phone,
};

export const PhoneLoading: Story = {
	...Loading,
	name: "Phone, calendars loading",
	globals: phone,
};

export const PhoneListFailed: Story = {
	...ListFailed,
	name: "Phone, calendars couldn't load",
	globals: phone,
};

/** The new calendar and its events say that it worked, not a message. */
export const Added: Story = {
	tags: ["!dev"],
	parameters: api(none),
	play: async () => {
		await subscribe();
		await expectFormGone();
		await expect(
			await page().findByRole("checkbox", { name: "Family" }),
		).toBeChecked();
		await expect(await page().findByText("Swimming lesson")).toBeVisible();
	},
};

/** Someone who had calendars ticked off sees the one they just added. */
export const AddedBesideTicked: Story = {
	name: "Added beside ticked calendars",
	tags: ["!dev"],
	args: { url: `${STORY_WEEK}?calendarId=${WORK_CALENDAR}` },
	parameters: api(some),
	play: async () => {
		await subscribe();
		await expectFormGone();
		await expect(
			await page().findByRole("checkbox", { name: "Family" }),
		).toBeChecked();
		await expect(
			page().getByRole("checkbox", { name: "Rowing club" }),
		).not.toBeChecked();
		await expect(await page().findByText("Swimming lesson")).toBeVisible();
	},
};

/** A phone has no sidebar, so adding ends on the sheet with the calendars. */
export const PhoneAdded: Story = {
	name: "Phone, added",
	tags: ["!dev"],
	parameters: api(none),
	globals: phone,
	play: async () => {
		await subscribe();
		const sheet = within(
			await page().findByRole("dialog", { name: "Calendars" }),
		);
		await expect(
			await sheet.findByRole("checkbox", { name: "Family" }),
		).toBeChecked();
		await expect(await page().findByText("Swimming lesson")).toBeVisible();
	},
};
