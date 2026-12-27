import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import { deletePutBack, putBack } from "@/mocks/story-frame/calendar-changes";
import {
	calendarStoryData,
	STORY_WEEK,
} from "@/mocks/story-frame/calendar-story-fixtures";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";

const having = (calendarChanges: (typeof putBack)[]) => ({
	msw: {
		handlers: mailHandlers(
			mailWorld({ ...calendarStoryData, calendarChanges }),
		),
	},
});

/** What the app says on any screen when a change to an event didn't arrive. */
const meta = {
	title: "Calendar/Change notice",
	component: AppStory,
	args: { url: STORY_WEEK },
	parameters: { layout: "fullscreen", ...having([putBack]) },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const page = () => within(document.body);

export const NotSaved: Story = {
	play: async () => {
		await expect(
			await page().findByText("Couldn't save this event"),
		).toBeVisible();
		await expect(
			page().getByText(/^Roadmap review, .*: Google didn't answer\.$/),
		).toBeVisible();
	},
};

export const NotSavedPhone: Story = {
	...NotSaved,
	globals: { viewport: { value: "mobile", isRotated: false } },
};

export const OverTheMail: Story = { ...NotSaved, args: { url: "/mail/inbox" } };

/** The second one waits until the first is closed. */
export const TwoPutBack: Story = {
	parameters: having([putBack, deletePutBack]),
	play: async () => {
		await expect(
			await page().findByText("Couldn't delete this event"),
		).toBeVisible();
		await userEvent.click(page().getByRole("button", { name: "Dismiss" }));
		await expect(
			await page().findByText("Couldn't save this event"),
		).toBeVisible();
	},
};
