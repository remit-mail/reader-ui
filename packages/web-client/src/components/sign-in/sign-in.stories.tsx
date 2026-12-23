import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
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
	mailAndCalendar,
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
			page.getByRole("button", { name: /^Microsoft/ }),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: /^Another mail account Such as Gmail/ }),
		).toBeVisible();
	},
};

export const PickAnAccountPhone: Story = { ...PickAnAccount, globals: phone };

export const PickAnAccountWithMail: Story = {
	parameters: having({ signInProviders: [GOOGLE_WITH_MAIL] }),
	play: async () => {
		await pickAccount();
		await expect(
			page.getByText("Gmail and Google Calendar. You sign in with Google."),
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

export const BeforeGoogleWithMail: Story = {
	parameters: having({ signInProviders: [GOOGLE_WITH_MAIL] }),
	play: async () => {
		await toProvider();
		await expect(
			page.getByText(
				"Tick every box, or Remit can't show your mail and calendar.",
			),
		).toBeVisible();
		await userEvent.click(page.getByRole("checkbox", { name: /^Mail/ }));
		await expect(
			page.getByText("Tick every box, or Remit can't show your calendar."),
		).toBeVisible();
	},
};

export const NothingTicked: Story = {
	parameters: having({ signInProviders: [GOOGLE_WITH_MAIL] }),
	play: async () => {
		const signIn = await toProvider();
		await userEvent.click(page.getByRole("checkbox", { name: /^Mail/ }));
		await userEvent.click(page.getByRole("checkbox", { name: /^Calendar/ }));
		await userEvent.click(signIn);
		await expect(await page.findByRole("alert")).toHaveTextContent(
			"Tick Mail, Calendar or both.",
		);
	},
};

/** A provider that no screen knows gets general words and a plain button. */
export const AnotherProvider: Story = {
	parameters: having({
		signInProviders: [
			{ key: "proton", name: "Proton", services: ["Calendar"] },
		],
	}),
	play: async () => {
		await pickAccount();
		await userEvent.click(page.getByRole("button", { name: "Continue" }));
		await expect(await signInButton("Proton")).toBeEnabled();
		await expect(page.getByText(/^Allow what Remit asks for/)).toBeVisible();
	},
};

const wrongIs = (text: string) => async () => {
	await expect(await page.findByText(text, OUTSIDE_STEP_LIST)).toBeVisible();
	await expect(await signInButton()).toBeEnabled();
};

export const BoxWithoutTick: Story = {
	name: "Back: a box without a tick",
	args: {
		url: `/settings/accounts?provider=google&oauthError=scope_not_granted&oauthEmail=${encodeURIComponent(ALICE)}&missingServices=Calendar`,
	},
	play: async () => {
		await wrongIs("Google didn't share your calendar. A box had no tick.")();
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
			await page.findByRole("button", { name: "Add Google Calendar" }),
		);
		await expect(await signInButton()).toBeEnabled();
		await expect(page.getByText(`Choose ${ALICE}.`)).toBeVisible();
	},
};
