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
	const button = await page().findByRole("button", { name: "Add calendar" });
	await waitFor(() => expect(button).toBeEnabled());
	await userEvent.click(button);
	return within(await page().findByRole("dialog", { name: "Add calendar" }));
};

const subscribe = async () => {
	const form = await openForm();
	await userEvent.type(
		form.getByLabelText("Calendar address"),
		"https://calendar.example/family/basic.ics",
	);
	await userEvent.type(form.getByLabelText("Calendar name"), "Family");
	await userEvent.click(form.getByRole("button", { name: "Add calendar" }));
	return form;
};

const expectFormGone = () =>
	waitFor(() =>
		expect(page().queryByRole("dialog", { name: "Add calendar" })).toBeNull(),
	);

/** The form that a late refusal opens again. */
const reopened = async () =>
	within(
		await page().findByRole(
			"dialog",
			{ name: "Add calendar" },
			{ timeout: 5000 },
		),
	);

const expectInView = (element: HTMLElement) =>
	waitFor(() => {
		const { top, bottom } = element.getBoundingClientRect();
		expect(top).toBeGreaterThanOrEqual(0);
		expect(bottom).toBeLessThanOrEqual(window.innerHeight);
	});

const expectRefused = async (form: ReturnType<typeof within>) => {
	const alert = await form.findByRole("alert", {}, { timeout: 5000 });
	await expect(alert).toHaveTextContent("The calendar was not added.");
	await expect(alert).toHaveTextContent(
		"There is no calendar at this address, or Remit isn't allowed to read it.",
	);
	await expect(form.getByLabelText("Calendar name")).toHaveValue("Family");
	await expect(page().getAllByRole("alert")).toHaveLength(1);
	await expectInView(alert);
	await expectInView(form.getByRole("button", { name: "Close" }));
};

/** With a keyboard the cursor is back in the address, to correct it. */
const expectAddressFocused = (form: ReturnType<typeof within>) =>
	waitFor(() => expect(form.getByLabelText("Calendar address")).toHaveFocus());

/**
 * A field with the focus would raise a phone's keyboard over the form, or take
 * the keys that were meant for the calendar.
 */
const expectNoFieldFocused = () =>
	expect(document.activeElement?.tagName).not.toBe("INPUT");

/** Closes the form while the address is still being read. */
const closeEarly = async (form: ReturnType<typeof within>) => {
	await form.findByRole("button", { name: "Adding…" });
	await userEvent.click(form.getByRole("button", { name: "Close" }));
	await expectFormGone();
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
			await form.findByRole("button", { name: "Adding…" }),
		).toBeDisabled();
	},
};

const notFound = { reason: "http_status", httpStatus: "404" };

/** No calendar at the address, or not a public one. What was typed stays, to correct it. */
export const Refused: Story = {
	parameters: api(some, { subscribe: "refused", refusedFor: notFound }),
	play: async () => {
		const form = await subscribe();
		await expectRefused(form);
		await expectAddressFocused(form);
	},
};

type Reason = MailHandlerOptions["refusedFor"];

/** The address couldn't be read for another reason, told in words of its own. */
const refusedFor = (reason: Reason, text: string): Story => ({
	parameters: api(some, { subscribe: "refused", refusedFor: reason }),
	play: async () => {
		const alert = await (await subscribe()).findByRole("alert");
		await expect(alert).toHaveTextContent(text);
		await expectInView(alert);
	},
});

export const RefusedSiteFault = refusedFor(
	{ reason: "http_status", httpStatus: "503" },
	"The website of this calendar can't send it right now.",
);

export const RefusedNoConnection = refusedFor(
	{ reason: "unreachable" },
	"Remit couldn't connect to the website of this calendar.",
);

export const RefusedTimeout = refusedFor(
	{ reason: "timeout" },
	"This calendar took too long to arrive.",
);

export const RefusedNotACalendar = refusedFor(
	{ reason: "not_a_calendar" },
	"Check that it is the address of the calendar itself",
);

export const RefusedSeveral = refusedFor(
	{ reason: "several_calendars" },
	"There is more than one calendar at this address",
);

/** An older server gives no reason. */
export const RefusedWithoutReason = refusedFor(
	undefined,
	"Remit couldn't read a calendar at this address. Copy it again",
);

/** Whoever closed the form early gets it back, with what they typed. */
export const RefusedAfterClosing: Story = {
	name: "Refused after closing the form",
	parameters: api(some, {
		subscribe: "refused",
		refusedFor: notFound,
		subscribeTakes: 2500,
	}),
	play: async () => {
		await closeEarly(await subscribe());
		await expectRefused(await reopened());
		await expectNoFieldFocused();
	},
};

/** Closed by accident, for example with a press beside the panel. */
export const ClosedAndOpened: Story = {
	name: "Closed and opened again",
	play: async () => {
		const form = await openForm();
		await userEvent.type(
			form.getByLabelText("Calendar address"),
			"https://calendar.example/family/basic.ics",
		);
		await userEvent.click(form.getByRole("button", { name: "Close" }));
		await expectFormGone();
		const again = await openForm();
		await expect(again.getByLabelText("Calendar address")).toHaveValue(
			"https://calendar.example/family/basic.ics",
		);
	},
};

/** Larger than the server takes. The server says how large it may be. */
export const TooLarge: Story = {
	name: "Too large",
	parameters: api(some, { subscribe: "tooLarge" }),
	play: async () => {
		const alert = await (await subscribe()).findByRole("alert");
		await expect(alert).toHaveTextContent(
			"This calendar is too large for Remit: a calendar can be at most 2.5 MB.",
		);
		await expectInView(alert);
	},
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
		await expectInView(alert);
	},
};

/** An address that Remit doesn't add calendars from. Copying it again doesn't help. */
export const AddressRefused: Story = {
	name: "Address that can't be used",
	parameters: api(some, {
		subscribe: "invalid",
		refusedFor: { reason: "address_refused" },
	}),
	play: async () => {
		const alert = await (await subscribe()).findByRole("alert");
		await expect(alert).toHaveTextContent("This address can't be used.");
		await expect(alert).not.toHaveTextContent("Copy the whole address again.");
		await expectInView(alert);
	},
};

export const Loading: Story = {
	name: "Calendars loading",
	parameters: api(some, { calendars: "holds" }),
	play: async () => {
		await expect(
			await page().findByRole("button", { name: "Add calendar" }),
		).toBeDisabled();
	},
};

export const ListFailed: Story = {
	name: "Calendars couldn't load",
	parameters: api(some, { calendars: "fails" }),
	play: async () => {
		await expect(
			await page().findByText("Couldn't load your calendars"),
		).toBeVisible();
		await expect(page().getAllByRole("alert")).toHaveLength(1);
		await expect(page().getByRole("button", { name: "Retry" })).toBeVisible();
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
	play: async () => {
		await openForm();
		await expectNoFieldFocused();
		await userEvent.click(page().getByRole("button", { name: "Close" }));
		await expectFormGone();
		await expectRefused(await subscribe());
	},
};

export const PhoneRefusedAfterClosing: Story = {
	...RefusedAfterClosing,
	name: "Phone, refused after closing the form",
	globals: phone,
};

export const PhoneClosedAndOpened: Story = {
	...ClosedAndOpened,
	name: "Phone, closed and opened again",
	globals: phone,
};

export const PhoneLoading: Story = {
	...Loading,
	play: undefined,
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

/** Closing the form early doesn't stop the adding, and it isn't sent twice. */
export const AddedAfterClosing: Story = {
	name: "Added after closing the form",
	tags: ["!dev"],
	args: { url: `${STORY_WEEK}?calendarId=${WORK_CALENDAR}` },
	parameters: api(some, { subscribeTakes: 2500 }),
	play: async () => {
		await closeEarly(await subscribe());
		const form = await openForm();
		await expect(form.getByLabelText("Calendar name")).toHaveValue("Family");
		await closeEarly(form);
		await expect(
			await page().findByRole(
				"checkbox",
				{ name: "Family" },
				{ timeout: 5000 },
			),
		).toBeChecked();
		await expect(await page().findByText("Swimming lesson")).toBeVisible();
		await expectFormGone();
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

/** Nobody presses anything: opening the calendar brings the change in. */
export const FollowsChange: Story = {
	name: "Follows a change in a subscribed calendar",
	tags: ["!dev"],
	parameters: api(some, { refresh: "changed" }),
	play: async () => {
		await expect(await page().findByText("Roadmap review")).toBeVisible();
		await expect(page().queryByText("Swimming lesson")).toBeNull();
		await expect(
			await page().findByText("Swimming lesson", {}, { timeout: 5000 }),
		).toBeVisible();
		await expect(page().queryByRole("alert")).toBeNull();
	},
};

const setVisibility = (state: DocumentVisibilityState) => {
	Object.defineProperty(document, "visibilityState", {
		configurable: true,
		get: () => state,
	});
	document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
};

/** Opened in a tab nobody looks at, it waits for the first look. */
export const FollowsOnceLookedAt: Story = {
	name: "Follows a change once it is looked at",
	tags: ["!dev"],
	parameters: api(some, { refresh: "changed" }),
	beforeEach: () => {
		setVisibility("hidden");
		return () => {
			Reflect.deleteProperty(document, "visibilityState");
		};
	},
	play: async () => {
		await expect(await page().findByText("Roadmap review")).toBeVisible();
		await new Promise((resolve) => setTimeout(resolve, 3000));
		await expect(page().queryByText("Swimming lesson")).toBeNull();
		setVisibility("visible");
		await expect(
			await page().findByText("Swimming lesson", {}, { timeout: 5000 }),
		).toBeVisible();
	},
};
