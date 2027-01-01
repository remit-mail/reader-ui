import type { RemitImapUpdateCalendarInput } from "@remit/api-http-client/types.gen.ts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { type HttpHandler, HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld } from "../../mocks/story-frame/mail-world";
import {
	GOOGLE_CALENDARS,
	GOOGLE_WITH_MAIL,
	mailAndCalendar,
} from "../../mocks/story-frame/sign-in-world";

/** "Family" is hidden at its provider, so it comes in turned off. */
const handlers = (): HttpHandler[] => {
	const world = mailWorld({
		signInProviders: [GOOGLE_WITH_MAIL],
		accounts: [mailAndCalendar()],
		calendars: GOOGLE_CALENDARS.map((calendar) => ({
			...calendar,
			subscriptionEnabled: calendar.displayName !== "Family",
		})),
	});
	return [
		http.patch("/api/calendars/:calendarId", async ({ params, request }) => {
			const patch = (await request.json()) as RemitImapUpdateCalendarInput;
			const calendar = world.calendars.find(
				({ calendarId }) => calendarId === params.calendarId,
			);
			if (!calendar) return new HttpResponse(null, { status: 404 });
			return HttpResponse.json(Object.assign(calendar, patch));
		}),
		...mailHandlers(world),
	];
};

const meta = {
	title: "Playground/Shipped/Settings/Calendars/Connected calendars",
	component: AppStory,
	args: { url: "/settings/calendars" },
	parameters: { layout: "fullscreen", msw: { handlers: handlers() } },
	globals: { viewport: { value: "mobile", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const cardOf = async (canvasElement: HTMLElement, name: string) =>
	within(await within(canvasElement).findByRole("region", { name }));

/** Only what the server takes: no time zone, no secret address and no delete. */
export const Phone: Story = {
	play: async ({ canvasElement }) => {
		const family = await cardOf(canvasElement, "Family");
		await expect(family.getByRole("button", { name: "Turn on" })).toBeVisible();
		await expect(family.queryByText("Time zone")).toBeNull();
		await expect(
			family.queryByRole("button", { name: "Delete calendar" }),
		).toBeNull();
	},
};

export const Desktop: Story = {
	...Phone,
	globals: { viewport: { value: "desktop", isRotated: false } },
};

export const TurnedOn: Story = {
	parameters: { msw: { handlers: handlers() } },
	play: async ({ canvasElement }) => {
		const family = await cardOf(canvasElement, "Family");
		await userEvent.click(family.getByRole("button", { name: "Turn on" }));
		await expect(
			await family.findByRole("button", { name: "Turn off" }),
		).toBeVisible();
	},
};
