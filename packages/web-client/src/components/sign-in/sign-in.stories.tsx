import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import {
	REDIRECT_STALL_MS,
	redirectStallMessage,
} from "../../hooks/useRedirectEnded";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { type MailWorld, mailWorld } from "../../mocks/story-frame/mail-world";
import {
	ACCOUNT,
	ALICE,
	appPassword,
	calendarOnly,
	GOOGLE,
	GOOGLE_WITH_MAIL,
	MICROSOFT,
	mailAndCalendar,
	NORTHWIND,
	outlookEnded,
} from "../../mocks/story-frame/sign-in-world";

const having = (world: Partial<MailWorld>) => ({
	msw: {
		handlers: mailHandlers(mailWorld({ signInProviders: [GOOGLE], ...world })),
	},
});

const meta = {
	title: "Playground/Shipped/Settings/Accounts/Sign in with a provider",
	component: AppStory,
	args: { url: "/settings/accounts" },
	parameters: { layout: "fullscreen", ...having({}) },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const phone = { viewport: { value: "mobile", isRotated: false } };

const page = within(document.body);

/** The open step, which the step list repeats. */
const OUTSIDE_STEP_LIST = { ignore: "li *" };

/** The step's own button. The step list names the step the same. */
const signInButton = async (name = "Google") => {
	await page.findByRole("heading", { name: `Sign in with ${name}` });
	const found = page
		.getAllByRole("button", { name: `Sign in with ${name}` })
		.at(-1);
	if (!found) throw new Error(`no button to sign in with ${name}`);
	return found;
};

const pickAccount = async () => {
	await userEvent.click(
		await page.findByRole("button", { name: "Add account" }),
	);
	await page.findByRole("heading", {
		name: "Which account do you want to add?",
	});
};

const toProvider = async () => {
	await pickAccount();
	await userEvent.click(page.getByRole("button", { name: "Continue" }));
	return signInButton();
};

export const PickAnAccount: Story = {
	play: async () => {
		await pickAccount();
		await expect(
			page.getByRole("button", { name: /^Google Calendar/ }),
		).toHaveAttribute("aria-pressed", "true");
		await expect(
			page.getByRole("button", {
				name: /^Another mail provider Such as Gmail/,
			}),
		).toBeVisible();
	},
};

export const PickAnAccountPhone: Story = { ...PickAnAccount, globals: phone };

export const PickAnAccountWithMail: Story = {
	parameters: having({ signInProviders: [GOOGLE_WITH_MAIL, MICROSOFT] }),
	play: async () => {
		await pickAccount();
		await expect(
			page.getByText("Gmail and Google Calendar. You sign in with Google."),
		).toBeVisible();
		await expect(
			page.getByText(
				"Outlook.com and Microsoft 365. You sign in with Microsoft.",
			),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: /Such as iCloud, Fastmail or/ }),
		).toBeVisible();
	},
};

export const BeforeGoogle: Story = {
	play: async () => {
		await expect(await toProvider()).toBeEnabled();
		await expect(page.getByText("Choose your account.")).toBeVisible();
		await expect(page.queryByRole("checkbox")).toBeNull();
	},
};

export const BeforeGooglePhone: Story = { ...BeforeGoogle, globals: phone };

/** Nothing is ticked, so nobody gets past the choice without seeing it. */
export const BeforeGoogleWithMail: Story = {
	parameters: having({ signInProviders: [GOOGLE_WITH_MAIL] }),
	play: async () => {
		const signIn = await toProvider();
		const mail = page.getByRole("checkbox", { name: "Mail" });
		const calendar = page.getByRole("checkbox", { name: "Calendar" });
		await expect(mail).toBeVisible();
		await expect(mail).not.toBeChecked();
		await expect(calendar).toBeVisible();
		await expect(calendar).not.toBeChecked();
		await userEvent.click(signIn);
		await expect(await page.findByRole("alert")).toHaveTextContent(
			"Tick Mail, Calendar or both.",
		);
	},
};

export const BeforeGoogleWithMailPhone: Story = {
	...BeforeGoogleWithMail,
	globals: phone,
};

export const CalendarPicked: Story = {
	parameters: having({ signInProviders: [GOOGLE_WITH_MAIL] }),
	play: async () => {
		await toProvider();
		await userEvent.click(page.getByText("See and change your events here."));
		await expect(
			page.getByRole("checkbox", { name: "Calendar" }),
		).toBeChecked();
		await expect(
			page.getByRole("checkbox", { name: "Mail" }),
		).not.toBeChecked();
		await expect(page.getByText(/^Tick every box/)).toBeVisible();
	},
};

const wrongIs = (text: string, name?: string) => async () => {
	await expect(await page.findByText(text, OUTSIDE_STEP_LIST)).toBeVisible();
	await expect(await signInButton(name)).toBeEnabled();
};

const realSetTimeout = window.setTimeout;

const stallAtOnce: Window["setTimeout"] = (handler, delay, ...rest) =>
	realSetTimeout(handler, delay === REDIRECT_STALL_MS ? 0 : delay, ...rest);

const northwind = having({ signInProviders: [NORTHWIND] });

/**
 * The app holds no word about this provider, so all of it comes from the
 * server. Its page never opens here, as when something blocks the redirect.
 */
export const AnotherProvider: Story = {
	name: "A made-up provider: pick it, and sign in",
	parameters: northwind,
	beforeEach: () => () => {
		Reflect.set(window, "setTimeout", realSetTimeout);
	},
	play: async () => {
		await pickAccount();
		await expect(
			page.getByRole("button", {
				name: /^Northwind Northwind Post and Northwind Agenda\./,
			}),
		).toHaveAttribute("aria-pressed", "true");
		await userEvent.click(page.getByRole("button", { name: "Continue" }));
		const signIn = await signInButton("Northwind");
		await userEvent.click(page.getByRole("checkbox", { name: "Calendar" }));
		await expect(
			page.getByText("Type the code that Northwind sends you."),
		).toBeVisible();
		Reflect.set(window, "setTimeout", stallAtOnce);
		await userEvent.click(signIn);
		await wrongIs(redirectStallMessage("Northwind"), "Northwind")();
	},
};

export const AnotherProviderPhone: Story = {
	...AnotherProvider,
	name: "A made-up provider: pick it, and sign in — phone",
	globals: phone,
};

export const AnotherProviderBack: Story = {
	name: "A made-up provider: back without the calendar",
	args: {
		url: `/settings/accounts?provider=${NORTHWIND.key}&oauthError=scope_not_granted&missingServices=Calendar`,
	},
	parameters: northwind,
	play: wrongIs("Northwind didn't share your calendar.", "Northwind"),
};

export const AnotherProviderConnected: Story = {
	name: "A made-up provider: the account in the settings",
	parameters: having({
		signInProviders: [NORTHWIND],
		accounts: [
			mailAndCalendar(
				{},
				{
					provider: NORTHWIND.key,
					name: NORTHWIND.name,
					grantedServices: ["Mail"],
				},
			),
		],
	}),
	play: async () => {
		await userEvent.click(
			await page.findByRole("button", { name: "Remove account" }),
		);
		await expect(
			await page.findByRole("link", { name: "its list of apps" }),
		).toHaveAttribute("href", NORTHWIND.look.connectedAppsUrl);
	},
};

export const BoxWithoutTick: Story = {
	name: "Back: a box without a tick",
	args: {
		url: `/settings/accounts?provider=google&oauthError=scope_not_granted&oauthEmail=${encodeURIComponent(ALICE)}&missingServices=Calendar`,
	},
	play: async () => {
		await wrongIs("Google didn't share your calendar.")();
		await expect(page.getByText(`Choose ${ALICE}.`)).toBeVisible();
	},
};

export const BoxWithoutTickPhone: Story = {
	...BoxWithoutTick,
	name: "Back: a box without a tick — phone",
	globals: phone,
};

export const OtherAccount: Story = {
	name: "Back: another account",
	args: {
		url: `/settings/accounts?provider=google&oauthError=other_account&oauthEmail=alice%40acme.example&accountId=${ACCOUNT}`,
	},
	parameters: having({ accounts: [calendarOnly({ state: "Ended" })] }),
	play: async () => {
		await wrongIs(`You chose alice@acme.example. Remit needs ${ALICE}.`)();
		await expect(page.getByText(`Choose ${ALICE}.`)).toBeVisible();
	},
};

export const Stopped: Story = {
	name: "Back: stopped at Google",
	args: { url: "/settings/accounts?provider=google&oauthError=access_denied" },
	play: wrongIs("You stopped at Google. Nothing changed in Remit."),
};

export const MailLoginRefused: Story = {
	name: "Back: the mail server refused the sign-in",
	args: {
		url: `/settings/accounts?provider=${MICROSOFT.key}&oauthError=mail_login_failed`,
	},
	parameters: having({ signInProviders: [MICROSOFT] }),
	play: wrongIs(
		`Signing in with Microsoft didn't work. Nothing changed in Remit. ${MICROSOFT.look.mailHelp}`,
		"Microsoft",
	),
};

export const MailLoginRefusedPhone: Story = {
	...MailLoginRefused,
	name: "Back: the mail server refused the sign-in — phone",
	globals: phone,
};

/** Outlook goes through the same step. */
export const SignInAgainOutlook: Story = {
	parameters: having({
		accounts: [outlookEnded()],
		signInProviders: [MICROSOFT],
	}),
	play: async () => {
		await userEvent.click(
			await page.findByRole("button", { name: "Sign in again" }),
		);
		await expect(await signInButton("Microsoft")).toBeEnabled();
		await expect(
			page.getByRole("dialog", { name: "Sign in again" }),
		).toBeVisible();
		await expect(page.getByText(/^Allow what Remit asks for/)).toBeVisible();
	},
};

const signInAgain = async () => {
	await userEvent.click(
		await page.findByRole("button", { name: "Sign in again" }),
	);
	await expect(await signInButton()).toBeEnabled();
	await expect(page.getByText(`Choose ${ALICE}.`)).toBeVisible();
};

export const SignInAgain: Story = {
	parameters: having({ accounts: [calendarOnly({ state: "Ended" })] }),
	play: signInAgain,
};

export const SignInAgainWithMail: Story = {
	parameters: having({
		accounts: [mailAndCalendar({}, { state: "Ended" })],
		signInProviders: [GOOGLE_WITH_MAIL],
	}),
	play: signInAgain,
};

export const AddCalendar: Story = {
	parameters: having({ accounts: [appPassword()] }),
	play: async () => {
		await userEvent.click(
			await page.findByRole("switch", { name: "Calendar" }),
		);
		await expect(await signInButton()).toBeEnabled();
		await expect(page.getByText(`Choose ${ALICE}.`)).toBeVisible();
	},
};
