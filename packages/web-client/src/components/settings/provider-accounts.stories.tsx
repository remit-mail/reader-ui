import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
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
	MICROSOFT,
	mailAndCalendar,
	outlookEnded,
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

/** What a person can see and press now, without scrolling. */
const isInSight = (element: HTMLElement): boolean => {
	const { left, top, width, height } = element.getBoundingClientRect();
	const atCentre = document.elementFromPoint(
		left + width / 2,
		top + height / 2,
	);
	return atCentre !== null && element.contains(atCentre);
};

const switchesOf = async (email: string) => {
	const card = within(await page.findByRole("region", { name: email }));
	return {
		mail: card.getByRole("switch", { name: "Mail" }),
		calendar: card.getByRole("switch", { name: "Calendar" }),
	};
};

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
		const { mail, calendar } = await switchesOf(ALICE);
		await expect(mail).toBeChecked();
		await expect(calendar).not.toBeChecked();
		await expect(
			page.getByText("Off. To turn it on, you sign in with Google."),
		).toBeVisible();
	},
};

export const AppPasswordPhone: Story = { ...AppPassword, globals: phone };

export const AppPasswordAndCalendar: Story = {
	parameters: having({ accounts: [appPassword(googleSignIn())] }),
	play: async () => {
		const { mail, calendar } = await switchesOf(ALICE);
		await expect(mail).toBeChecked();
		await expect(calendar).toBeChecked();
		await expect(page.getByRole("button", { name: "Manage" })).toBeVisible();
	},
};

export const SignInEnded: Story = {
	parameters: having({
		accounts: [appPassword(googleSignIn({ state: "Ended" }))],
	}),
	play: async () => {
		await expect(
			await page.findByText("Sign in again to go on. Your mail still works."),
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
				{ state: "Ended" },
			),
		],
	}),
	play: async () => {
		await expect(
			await page.findByText("Sign in again to go on."),
		).toBeVisible();
		await expect(page.queryByRole("button", { name: "Reconnect" })).toBeNull();
	},
};

export const RemoveAccount: Story = {
	parameters: having({
		accounts: [calendarOnly()],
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

const toConfirm = (account: RemitImapAccountResponse) => ({
	...account,
	folderAppointments: account.folderAppointments.map(({ role }) => ({
		role,
		source: "Proposed" as const,
	})),
});

/**
 * Every account can also ask about its folders. That question used to stand
 * between an account and its switches, and pushed them off a phone's screen.
 */
export const AmongOtherQuestions: Story = {
	name: "Mail and calendar, while each account asks about its folders",
	parameters: having({
		signInProviders: [GOOGLE_WITH_MAIL],
		accounts: [mailAndCalendar(), ...mailWorld().accounts].map(toConfirm),
	}),
	play: async () => {
		const { mail, calendar } = await switchesOf(ALICE);
		await waitFor(() => expect(isInSight(mail)).toBe(true));
		await expect(isInSight(calendar)).toBe(true);
		const [question] = page.getAllByText(/^Confirm special folders/);
		await expect(calendar.getBoundingClientRect().bottom).toBeLessThan(
			question.getBoundingClientRect().top,
		);
	},
};

export const AmongOtherQuestionsPhone: Story = {
	...AmongOtherQuestions,
	name: "Mail and calendar, while each account asks about its folders — phone",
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
		await expect((await switchesOf(ALICE)).calendar).not.toBeChecked();
		await expect(
			page.getByText("Off. To turn it on, you sign in with Google."),
		).toBeVisible();
	},
};

export const CalendarRefused: Story = {
	parameters: {
		msw: {
			handlers: [
				http.patch("/api/accounts/:accountId", () =>
					HttpResponse.json(
						{ message: "The server refused the change. Try again later." },
						{ status: 400 },
					),
				),
				...having({
					signInProviders: [GOOGLE_WITH_MAIL],
					accounts: [mailAndCalendar({ syncedServices: ["Mail"] })],
				}).msw.handlers,
			],
		},
	},
	play: async () => {
		const { calendar } = await switchesOf(ALICE);
		await userEvent.click(calendar);
		await expect(
			await page.findByText("Couldn't turn calendar on"),
		).toBeVisible();
		await expect(calendar).not.toBeChecked();
	},
};

/** Nothing uses the sign-in any more, so Remit can forget it. */
export const RemoveTheSignIn: Story = {
	parameters: having({
		accounts: [{ ...appPassword(googleSignIn()), syncedServices: ["Mail"] }],
	}),
	play: async () => {
		await userEvent.click(
			await page.findByRole("button", {
				name: "Remove the sign-in with Google",
			}),
		);
		await expect(
			await page.findByText(
				/^Your Google calendars go from Remit\. .* at Google\.$/,
			),
		).toBeVisible();
	},
};

export const RemoveTheSignInPhone: Story = {
	...RemoveTheSignIn,
	globals: phone,
};

const askMailOff = async () => {
	await userEvent.click((await switchesOf(ALICE)).mail);
	return within(await page.findByRole("dialog", { name: "Turn mail off?" }));
};

export const TurnMailOff: Story = {
	name: "Mail, before it goes off",
	parameters: having({
		signInProviders: [GOOGLE_WITH_MAIL],
		accounts: [mailAndCalendar()],
	}),
	play: async () => {
		const asks = await askMailOff();
		await expect(
			asks.getByText("The mail server keeps everything."),
		).toBeVisible();
		await expect(
			asks.getByText(
				"Changes you just made are still sent to the mail server.",
			),
		).toBeVisible();
	},
};

export const TurnMailOffPhone: Story = {
	...TurnMailOff,
	name: "Mail, before it goes off — phone",
	globals: phone,
};

const outOfReach = { lastError: "Invalid credentials" };

export const TurnMailOffOutOfReach: Story = {
	name: "Mail out of reach, before it goes off",
	parameters: having({
		accounts: [{ ...appPassword(googleSignIn()), ...outOfReach }],
	}),
	play: async () => {
		const asks = await askMailOff();
		await expect(
			asks.getByText(/^Remit couldn't reach this mailbox, .* hidden\.$/),
		).toBeVisible();
	},
};

export const TurnMailOffOutOfReachPhone: Story = {
	...TurnMailOffOutOfReach,
	name: "Mail out of reach, before it goes off — phone",
	globals: phone,
};

export const MailTurnedOff: Story = {
	parameters: having({
		signInProviders: [GOOGLE_WITH_MAIL],
		accounts: [mailAndCalendar({ syncedServices: ["Calendar"] })],
	}),
	play: async () => {
		await expect(
			await page.findByText(/^Off\. Your mail doesn't show/),
		).toBeVisible();
	},
};

export const MailTurnedOffPhone: Story = { ...MailTurnedOff, globals: phone };

/** The card says why the copy stays, and what went wrong. */
export const MailTurnedOffOutOfReach: Story = {
	name: "Mail out of reach, turned off",
	parameters: having({
		accounts: [
			{
				...appPassword(googleSignIn()),
				...outOfReach,
				syncedServices: ["Calendar"],
			},
		],
	}),
	play: async () => {
		await expect(
			await page.findByText(/^Off\. Remit couldn't reach this mailbox/),
		).toBeVisible();
		await expect(page.getByText(outOfReach.lastError)).toBeVisible();
	},
};

export const MailTurnedOffOutOfReachPhone: Story = {
	...MailTurnedOffOutOfReach,
	name: "Mail out of reach, turned off — phone",
	globals: phone,
};

export const CalendarTurnedOff: Story = {
	parameters: having({
		signInProviders: [GOOGLE_WITH_MAIL],
		accounts: [mailAndCalendar({ syncedServices: ["Mail"] })],
	}),
	play: async () => {
		await expect(
			await page.findByText(
				"Off. Your events are only hidden. Remit keeps them.",
			),
		).toBeVisible();
	},
};

/** The mail server's own words stay, because a new sign-in doesn't fix them all. */
export const Outlook: Story = {
	parameters: having({
		signInProviders: [MICROSOFT],
		accounts: [
			outlookEnded({
				lastError:
					"535 5.7.139 Authentication unsuccessful, SmtpClientAuthentication is disabled for the Tenant.",
			}),
		],
		calendars: [],
	}),
	play: async () => {
		await expect(
			await page.findByText("Microsoft ended the sign-in."),
		).toBeVisible();
		await expect(
			page.getByText(/SmtpClientAuthentication is disabled/),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: "Sign in again" }),
		).toBeVisible();
	},
};

export const NotOfferedHere: Story = {
	name: "Its provider isn't offered here",
	parameters: having({ accounts: [outlookEnded()], calendars: [] }),
	play: async () => {
		await expect(
			await page.findByText(
				"Nobody can sign in with Microsoft on this Remit yet.",
			),
		).toBeVisible();
		await expect(
			page.queryByRole("button", { name: "Sign in again" }),
		).toBeNull();
	},
};
