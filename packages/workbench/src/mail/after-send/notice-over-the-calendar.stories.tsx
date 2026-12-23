import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	calendarStoryData,
	STORY_WEEK,
} from "@/mocks/story-frame/calendar-story-fixtures";
import { mailHandlers } from "@/mocks/story-frame/mail-handlers";
import { mailWorld } from "@/mocks/story-frame/mail-world";
import { invitations, type Mail, mayHaveBeenSent, notSent } from "./mails";
import { NoticeDrawing } from "./NoticeDrawing";

const over = (mails: Mail[]): Story => ({
	args: { mails },
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({ ...calendarStoryData, outbox: mails }),
			),
		},
	},
});

const meta = {
	title: "Playground/Proposed/After Send/Notice over the calendar",
	tags: ["proposed"],
	component: NoticeDrawing,
	args: { url: STORY_WEEK, mails: [] },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof NoticeDrawing>;
export default meta;

type Story = StoryObj<typeof meta>;

export const OneNotSent: Story = over(invitations(notSent, 1));

export const SeveralNotSent: Story = over(invitations(notSent, 7));

export const OneMayHaveBeenSent: Story = over(invitations(mayHaveBeenSent, 1));

export const SeveralMayHaveBeenSent: Story = over(
	invitations(mayHaveBeenSent, 2),
);
