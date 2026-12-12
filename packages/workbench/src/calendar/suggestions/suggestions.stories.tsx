import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "@/mocks/story-frame/AppStory";
import {
	billingSuggestion,
	calendarStoryData,
	STORY_WEEK,
} from "@/mocks/story-frame/calendar-story-fixtures";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";

const pendingAre = (calendarSuggestions: (typeof billingSuggestion)[]) =>
	mailHandlers(mailWorld({ ...calendarStoryData, calendarSuggestions }));

const meta = {
	title: "Calendar/Suggestions",
	component: AppStory,
	args: { url: `${STORY_WEEK}/suggestion/${billingSuggestion.suggestionId}` },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: pendingAre([billingSuggestion]) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

export const ZoneNobodyCouldPlace: Story = {
	parameters: {
		msw: {
			handlers: pendingAre([
				{
					...billingSuggestion,
					dtStart: "2026-06-11T09:00:00+00:00",
					dtEnd: "2026-06-11T10:00:00+00:00",
					endsAtUtc: "2026-06-11T10:00:00Z",
					zoneCertainty: "Ambiguous",
				},
			]),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByLabelText("Start time")).toHaveValue(
			"09:00",
		);
		await expect(
			canvas.getByText(/named a time zone nothing could resolve/),
		).toBeVisible();
	},
};

export const NoLongerWaiting: Story = {
	parameters: { msw: { handlers: pendingAre([]) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText(/no longer waiting on you/),
		).toBeVisible();
	},
};

export const SaysWhatIsMissing: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const title = await canvas.findByLabelText("Title");
		await userEvent.clear(title);
		await userEvent.click(canvas.getByRole("button", { name: "Add" }));
		await expect(await canvas.findByRole("alert")).toHaveTextContent(
			"Give the event a title",
		);
	},
};

export const OpenedFromTheWaitingCard: Story = {
	args: { url: STORY_WEEK },
	globals: { viewport: { value: "desktop" } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Change first" }),
		);
		await expect(await canvas.findByLabelText("Title")).toHaveValue(
			"Billing migration kickoff",
		);
		await expect(canvas.getByLabelText("Location")).toHaveValue("Room Noord");
		await expect(canvas.getByLabelText("Date")).toHaveValue("2026-06-11");
	},
};
