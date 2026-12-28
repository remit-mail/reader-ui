import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld, NOW } from "../../mocks/story-frame/mail-world";
import { onboardingHandlers } from "../../mocks/story-frame/onboarding-handlers";
import {
	ALICE,
	calendarOnly,
	GOOGLE_WITH_MAIL,
	MICROSOFT,
	mailAndCalendar,
} from "../../mocks/story-frame/sign-in-world";
import { makeAccount } from "../../test-support/fixtures";

const WORK = "alice@northwind.example";

const world = mailWorld({
	signInProviders: [GOOGLE_WITH_MAIL, MICROSOFT],
	accounts: [
		mailAndCalendar({ lastSyncAt: NOW }),
		makeAccount({
			accountId: "acc-work",
			email: WORK,
			displayName: "Work",
			lastSyncAt: NOW,
			syncMonths: 6,
		}),
	],
});

const meta = {
	title: "Playground/Shipped/Settings/Mail age",
	component: AppStory,
	args: { url: "/settings/accounts" },
	parameters: { layout: "fullscreen", msw: { handlers: mailHandlers(world) } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;
type Canvas = ReturnType<typeof within>;

const phone = { viewport: { value: "mobile", isRotated: false } };

const page = within(document.body);

const press = async (name: string | RegExp) =>
	userEvent.click(await page.findByRole("button", { name }));

const cardOf = async (email: string) =>
	within(await page.findByRole("region", { name: email }));

const limitTo = async (canvas: Canvas, months: string) => {
	const field = await canvas.findByRole("textbox", { name: "Months" });
	await userEvent.clear(field);
	if (months) await userEvent.type(field, months);
	await expect(
		canvas.getByRole("radio", { name: /^Only sync mail/ }),
	).toBeChecked();
};

/** An IMAP account has no switch for its mail, and the same choice. */
export const InSettings: Story = {
	play: async () => {
		const google = await cardOf(ALICE);
		await expect(
			google.getByRole("radio", { name: "Fetch all mail" }),
		).toBeChecked();
		await expect(google.queryByRole("button", { name: "Save" })).toBeNull();
		const work = await cardOf(WORK);
		await expect(
			work.getByRole("radio", {
				name: "Only sync mail from the last 6 months",
			}),
		).toBeChecked();
		await limitTo(google, "12");
		await expect(google.getByRole("button", { name: "Save" })).toBeVisible();
	},
};

export const InSettingsPhone: Story = { ...InSettings, globals: phone };

export const WrongNumberInSettings: Story = {
	globals: phone,
	play: async () => {
		const work = await cardOf(WORK);
		await limitTo(work, "0");
		await userEvent.click(work.getByRole("button", { name: "Save" }));
		await expect(
			work.getByText("Enter a whole number from 1 to 600."),
		).toBeVisible();
	},
};

export const RefusedInSettings: Story = {
	globals: phone,
	parameters: {
		msw: {
			handlers: [
				http.patch("/api/accounts/:accountId", () =>
					HttpResponse.json(
						{ message: "The server refused the change. Try again later." },
						{ status: 400 },
					),
				),
				...mailHandlers(world),
			],
		},
	},
	play: async () => {
		const work = await cardOf(WORK);
		await limitTo(work, "3");
		await userEvent.click(work.getByRole("button", { name: "Save" }));
		await expect(
			await work.findByText("Couldn't save how much mail to sync"),
		).toBeVisible();
	},
};

const addAccount = async (name: RegExp) => {
	await press("Add account");
	await press(name);
	await press("Continue");
};

export const WithGoogle: Story = {
	play: async () => {
		await addAccount(/^Google/);
		await expect(page.queryByRole("textbox", { name: "Months" })).toBeNull();
		const mail = await page.findByRole("checkbox", { name: "Mail" });
		await userEvent.click(mail);
		await limitTo(page, "12");
		await userEvent.click(page.getByText(/^Older mail isn't in Remit's lists/));
		await expect(mail).toBeChecked();
	},
};

export const WithGooglePhone: Story = { ...WithGoogle, globals: phone };

export const WrongNumberWithGoogle: Story = {
	globals: phone,
	play: async () => {
		await addAccount(/^Google/);
		await userEvent.click(await page.findByRole("checkbox", { name: "Mail" }));
		await limitTo(page, "");
		await userEvent.keyboard("{Enter}");
		await expect(
			await page.findByText("Enter a whole number from 1 to 600."),
		).toBeVisible();
	},
};

export const WithOutlook: Story = {
	play: async () => {
		await addAccount(/^Microsoft/);
		await limitTo(page, "12");
	},
};

export const WithOutlookPhone: Story = { ...WithOutlook, globals: phone };

/** Its first mail is read right after this sign-in too. */
export const AddingMailToACalendar: Story = {
	globals: phone,
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					signInProviders: [GOOGLE_WITH_MAIL],
					accounts: [calendarOnly()],
					mailboxes: [],
				}),
			),
		},
	},
	play: async () => {
		await userEvent.click(await page.findByRole("switch", { name: "Mail" }));
		await expect(
			await page.findByRole("radio", { name: "Fetch all mail" }),
		).toBeChecked();
	},
};

const fillAddress = async () => {
	await addAccount(/^Another mail provider/);
	await userEvent.type(await page.findByLabelText("Email address"), WORK);
	await limitTo(page, "12");
};

export const WithAPassword: Story = { play: fillAddress };

export const WithAPasswordPhone: Story = { ...WithAPassword, globals: phone };

/** The server's total counts older mail too, so there is no total and no bar. */
export const FirstRead: Story = {
	parameters: {
		msw: {
			handlers: [
				...onboardingHandlers({
					sync: {
						syncPhase: "syncing_inbox",
						mailboxCountTotal: 6,
						mailboxCountSynced: 0,
						mailboxes: [
							{
								mailboxId: "mbx-new-inbox",
								fullPath: "INBOX",
								phase: "syncing",
								messagesTotal: 48210,
								messagesSynced: 1240,
								highWaterMarkUid: 0,
							},
						],
					},
				}),
				...mailHandlers(world),
			],
		},
	},
	play: async () => {
		await fillAddress();
		await press("Continue");
		await userEvent.type(await page.findByLabelText(/Password/), "made-up");
		await press("Test connection");
		await expect(
			await page.findByText("1,240 messages", undefined, { timeout: 4000 }),
		).toBeVisible();
		await expect(page.queryByText(/48,210/)).toBeNull();
	},
};

export const FirstReadPhone: Story = { ...FirstRead, globals: phone };
