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
			syncFrom: "2025-06-28T00:00:00+02:00",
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

const DAY = "2025-12-28";

const startFrom = async (canvas: Canvas, day: string) => {
	const choice = within(await canvas.findByRole("radiogroup"));
	const field = choice.getByLabelText("Start date");
	await userEvent.clear(field);
	await userEvent.type(field, day);
	await expect(
		canvas.getByRole("radio", { name: /^Start synchronizing mail from/ }),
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
				name: "Start synchronizing mail from 28 June 2025",
			}),
		).toBeChecked();
		await startFrom(google, DAY);
		await expect(google.getByRole("button", { name: "Save" })).toBeVisible();
	},
};

export const InSettingsPhone: Story = { ...InSettings, globals: phone };

export const FutureDateInSettings: Story = {
	globals: phone,
	play: async () => {
		const work = await cardOf(WORK);
		await startFrom(work, "9999-12-31");
		await userEvent.click(work.getByRole("button", { name: "Save" }));
		await expect(
			work.getByText("Choose a date from 1970 up to today."),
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
		await startFrom(work, DAY);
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
		await expect(page.queryByRole("radiogroup")).toBeNull();
		const mail = await page.findByRole("checkbox", { name: "Mail" });
		await userEvent.click(mail);
		await startFrom(page, DAY);
		await userEvent.click(page.getByText(/you can change the date later\.$/));
		await expect(mail).toBeChecked();
	},
};

export const WithGooglePhone: Story = { ...WithGoogle, globals: phone };

export const NoDateWithGoogle: Story = {
	globals: phone,
	play: async () => {
		await addAccount(/^Google/);
		await userEvent.click(await page.findByRole("checkbox", { name: "Mail" }));
		await userEvent.click(
			page.getByRole("radio", { name: "Start synchronizing mail from a date" }),
		);
		await userEvent.tab();
		await userEvent.keyboard("{Enter}");
		await expect(
			await page.findByText("Choose a date from 1970 up to today."),
		).toBeVisible();
	},
};

export const WithOutlook: Story = {
	play: async () => {
		await addAccount(/^Microsoft/);
		await startFrom(page, DAY);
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
	await startFrom(page, DAY);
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
