import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { type MailWorld, mailWorld } from "../../mocks/story-frame/mail-world";
import {
	ALICE,
	appPassword,
	calendarOnly,
	GOOGLE,
	GOOGLE_CALENDARS,
	GOOGLE_WITH_MAIL,
	googleSignIn,
	mailAndCalendar,
} from "../../mocks/story-frame/sign-in-world";

const having = (world: Partial<MailWorld>) => ({
	msw: {
		handlers: mailHandlers(
			mailWorld({
				signInProviders: [GOOGLE],
				calendars: GOOGLE_CALENDARS,
				...world,
			}),
		),
	},
});

const meta = {
	title: "Playground/Shipped/Settings/Accounts/With a provider",
	component: AppStory,
	args: { url: "/settings/accounts" },
	parameters: { layout: "fullscreen" },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const desktop = { viewport: { value: "desktop", isRotated: false } };
const phone = { viewport: { value: "mobile", isRotated: false } };

const page = within(document.body);

export const CalendarOnly: Story = {
	parameters: having({ accounts: [calendarOnly()], mailboxes: [] }),
	play: async () => {
		await expect(await page.findByText(ALICE)).toBeVisible();
		await expect(
			await page.findByRole("button", { name: "Choose calendars" }),
		).toBeVisible();
		await expect(page.queryByRole("button", { name: "Manage" })).toBeNull();
		await expect(page.queryByRole("switch")).toBeNull();
	},
};

export const CalendarOnlyPhone: Story = { ...CalendarOnly, globals: phone };

/** The folder list and the senders leave it out. */
export const CalendarOnlyInMail: Story = {
	name: "Calendar only, in the mail screens",
	args: { url: "/mail/inbox/compose" },
	parameters: having({
		accounts: [...mailWorld().accounts, calendarOnly()],
		mailboxes: mailWorld().mailboxes,
	}),
	play: async () => {
		await userEvent.click(await page.findByRole("combobox", { name: /^From/ }));
		await expect(await page.findAllByRole("option")).toHaveLength(2);
		await expect(page.queryByText(ALICE)).toBeNull();
	},
};

export const CalendarOnlyWithoutMail: Story = {
	globals: desktop,
	args: { url: "/mail/inbox" },
	parameters: having({
		accounts: [calendarOnly()],
		mailboxes: [],
		threads: [],
		outbox: [],
	}),
	play: async () => {
		await expect(
			await page.findByText("No mail accounts configured"),
		).toBeInTheDocument();
	},
};

export const AppPassword: Story = {
	parameters: having({ accounts: [appPassword()], calendars: [] }),
	play: async () => {
		await expect(
			await page.findByRole("button", { name: "Add Google Calendar" }),
		).toBeVisible();
	},
};

export const AppPasswordAndCalendar: Story = {
	parameters: having({ accounts: [appPassword(googleSignIn())] }),
	play: async () => {
		await expect(await page.findByText("Google Calendar")).toBeVisible();
		await expect(page.getByRole("button", { name: "Manage" })).toBeVisible();
	},
};

export const SignInEnded: Story = {
	parameters: having({
		accounts: [appPassword(googleSignIn({ state: "Ended", openChanges: 1 }))],
	}),
	play: async () => {
		await expect(
			await page.findByText(
				"Sign in again to go on. Your changes are kept until then. Your mail still works.",
			),
		).toBeVisible();
	},
};

export const SignInEndedPhone: Story = { ...SignInEnded, globals: phone };

export const SignInEndedWithMail: Story = {
	parameters: having({
		signInProviders: [GOOGLE_WITH_MAIL],
		accounts: [
			mailAndCalendar(
				{ connectionState: "reauth_required" },
				{ state: "Ended", openChanges: 2 },
			),
		],
	}),
	play: async () => {
		await expect(
			await page.findByText(
				"Sign in again to go on. Your changes are kept until then. This happens after a new Google password.",
			),
		).toBeVisible();
		await expect(page.queryByRole("button", { name: "Reconnect" })).toBeNull();
	},
};

export const StopUsingTheCalendar: Story = {
	parameters: having({
		accounts: [appPassword(googleSignIn({ openChanges: 2 }))],
	}),
	play: async () => {
		await userEvent.click(
			await page.findByRole("button", { name: "Stop using it" }),
		);
		await expect(
			await page.findByText(
				/2 calendar changes may not have reached Google\.$/,
			),
		).toBeVisible();
	},
};

export const RemoveAccount: Story = {
	parameters: having({
		accounts: [calendarOnly({ openChanges: 3 })],
		mailboxes: [],
	}),
	play: async () => {
		await userEvent.click(
			await page.findByRole("button", { name: "Remove account" }),
		);
		const asks = within(
			await page.findByRole("dialog", { name: "Remove this account?" }),
		);
		await expect(asks.getByText("Its calendars go from Remit.")).toBeVisible();
		await expect(
			asks.getByText("3 calendar changes may not have reached Google."),
		).toBeVisible();
		await expect(
			asks.getByRole("link", { name: "its list of apps" }),
		).toBeVisible();
	},
};

export const RemoveAccountPhone: Story = { ...RemoveAccount, globals: phone };

export const MailAndCalendar: Story = {
	parameters: having({
		signInProviders: [GOOGLE_WITH_MAIL],
		accounts: [mailAndCalendar()],
	}),
	play: async () => {
		await expect(
			await page.findByRole("switch", { name: "Mail" }),
		).toBeChecked();
		await expect(page.getByRole("switch", { name: "Calendar" })).toBeChecked();
		await expect(
			await page.findByRole("button", { name: "Choose calendars" }),
		).toBeVisible();
	},
};

export const MailAndCalendarPhone: Story = {
	...MailAndCalendar,
	globals: phone,
};

export const CalendarNotAddedYet: Story = {
	parameters: having({
		signInProviders: [GOOGLE_WITH_MAIL],
		accounts: [
			mailAndCalendar(
				{ syncedServices: ["Mail"] },
				{ grantedServices: ["Mail"] },
			),
		],
		calendars: [],
	}),
	play: async () => {
		await expect(
			await page.findByRole("button", { name: "Add Google Calendar" }),
		).toBeVisible();
		await expect(page.queryByRole("switch", { name: "Calendar" })).toBeNull();
	},
};

export const CalendarTurnedOff: Story = {
	parameters: having({
		signInProviders: [GOOGLE_WITH_MAIL],
		accounts: [mailAndCalendar({ syncedServices: ["Mail"] })],
	}),
	play: async () => {
		await expect(
			await page.findByText("Off. Your events are kept, but they don't show."),
		).toBeVisible();
	},
};

/** The server fills the same shape for Microsoft, so the screen is the same. */
export const Microsoft: Story = {
	parameters: having({
		signInProviders: [
			GOOGLE,
			{ key: "microsoft", name: "Microsoft", services: ["Mail", "Calendar"] },
		],
		accounts: [
			mailAndCalendar(
				{ email: "alice@outlook.example", authType: "oauthMicrosoft" },
				{ provider: "microsoft", name: "Microsoft", state: "Ended" },
			),
		],
		calendars: [],
	}),
	play: async () => {
		await expect(
			await page.findByText("Microsoft ended the sign-in."),
		).toBeVisible();
		await expect(page.getByText("Sign in again to go on.")).toBeVisible();
	},
};
