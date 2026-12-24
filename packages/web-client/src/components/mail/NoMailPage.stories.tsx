import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld } from "../../mocks/story-frame/mail-world";
import {
	calendarOnly,
	GOOGLE,
	GOOGLE_CALENDARS,
} from "../../mocks/story-frame/sign-in-world";

const meta = {
	title: "Playground/Shipped/Mail/No mail yet",
	component: AppStory,
	args: { url: "/mail/inbox" },
	parameters: {
		layout: "fullscreen",
		msw: {
			handlers: mailHandlers(
				mailWorld({
					accounts: [calendarOnly()],
					calendars: GOOGLE_CALENDARS,
					signInProviders: [GOOGLE],
					mailboxes: [],
					threads: [],
				}),
			),
		},
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const phone = { viewport: { value: "mobile", isRotated: false } };
const page = within(document.body);

/** Nothing of the mail is there: no search, no folders, nothing to write. */
export const OnlyACalendar: Story = {
	play: async () => {
		await page.findByRole("heading", { name: "There is no mail here yet." });
		for (const name of [/search/i, /compose/i, /new message/i, /inbox/i])
			await expect(page.queryByRole("button", { name })).toBeNull();
		await expect(page.queryByRole("searchbox")).toBeNull();
		await expect(page.getByRole("link", { name: "Settings" })).toBeVisible();
	},
};

export const OnlyACalendarPhone: Story = { ...OnlyACalendar, globals: phone };

export const AddsAMailAccount: Story = {
	play: async () => {
		await userEvent.click(
			await page.findByRole("button", { name: "Add a mail account" }),
		);
		await page.findByRole("heading", {
			name: "Which account do you want to add?",
		});
		await expect(
			page.getByRole("button", { name: /^Another mail account/ }),
		).toHaveAttribute("aria-pressed", "true");
	},
};

export const AddsAMailAccountPhone: Story = {
	...AddsAMailAccount,
	globals: phone,
};
