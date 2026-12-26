import type { Meta, StoryObj } from "@storybook/react-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import { mailWorld, NOW } from "../../mocks/story-frame/mail-world";
import { signedInAs } from "../../mocks/story-frame/session";
import { makeAccount } from "../../test-support/fixtures";

const accounts = [
	makeAccount({
		accountId: "acc-personal",
		email: "alice.tan@gmail.example",
		displayName: "Personal",
		lastSyncAt: NOW,
	}),
	makeAccount({
		accountId: "acc-work",
		email: "alice@northwind.example",
		displayName: "Work",
		lastSyncAt: NOW,
		lastError:
			"AUTHENTICATIONFAILED: [ALERT] Application-specific password required",
	}),
	makeAccount({
		accountId: "acc-forum",
		email: "alice@synthcollective.example",
		displayName: "Synthwave Forum",
		lastSyncAt: NOW,
		muted: { value: true, setAt: NOW },
	}),
];

const world = mailWorld({ accounts });

const meta = {
	title: "Playground/Shipped/Settings/Accounts",
	component: AppStory,
	args: { url: "/settings/accounts" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: mailHandlers(world) },
	},
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const desktop = { viewport: { value: "desktop", isRotated: false } };
const tablet = { viewport: { value: "tablet", isRotated: false } };
const phone = { viewport: { value: "mobile", isRotated: false } };

const page = within(document.body);

const openEditPanel = async (canvasElement: HTMLElement, index: number) => {
	const canvas = within(canvasElement);
	await canvas.findAllByRole("button", { name: "Manage" });
	const manage = canvas.getAllByRole("button", { name: "Manage" })[index];
	if (manage) await userEvent.click(manage);
	return page.findByRole("dialog", { name: "Edit Account" });
};

export const Accounts: Story = {
	globals: desktop,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Personal")).toBeVisible();
		await expect(canvas.getByText("3 accounts")).toBeVisible();
		await expect(
			canvas.getByText(/Application-specific password required/),
		).toBeVisible();
		await expect(
			canvas.getByRole("button", { name: "Reconnect" }),
		).toBeVisible();
		await expect(
			canvas.getAllByRole("button", { name: "Manage" }),
		).toHaveLength(2);
	},
};

export const AccountsScrolling: Story = {
	name: "Accounts — desktop, beyond the fold",
	globals: desktop,
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					accounts: Array.from({ length: 9 }, (_, index) =>
						makeAccount({
							accountId: `acc-${index + 1}`,
							email: `alice+${index + 1}@northwind.example`,
							displayName: `Account ${index + 1}`,
							lastSyncAt: NOW,
						}),
					),
				}),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Account 9");
		const leave = canvas.getByRole("button", {
			name: "Delete your Remit account",
		});
		leave.scrollIntoView();
		await expect(leave).toBeVisible();
		await expect(
			canvas.getByRole("heading", { name: "Accounts" }),
		).toBeVisible();
	},
};

export const AccountsMissingSyncDate: Story = {
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					accounts: [
						makeAccount({
							accountId: "acc-personal",
							email: "alice.tan@gmail.example",
							displayName: "Personal",
						}),
					],
				}),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText(/not checked yet/)).toBeVisible();
	},
};

export const ShellPhone: Story = {
	name: "Shell — phone",
	globals: phone,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Personal");
		await expect(
			canvas.getByRole("button", { name: "Open settings menu" }),
		).toBeVisible();
		await expect(
			canvas.getByRole("button", { name: "Back to mail" }),
		).toBeVisible();
	},
};

export const ShellTablet: Story = {
	name: "Shell — tablet",
	globals: tablet,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Personal");
		await expect(
			canvas.getByRole("button", { name: "Open settings menu" }),
		).toBeVisible();
	},
};

export const AccountsEmpty: Story = {
	name: "Accounts — empty",
	parameters: {
		msw: { handlers: mailHandlers(mailWorld({ accounts: [] })) },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("No accounts configured."),
		).toBeVisible();
		await expect(
			canvas.getByRole("button", { name: "Add your first account" }),
		).toBeVisible();
	},
};

export const AccountsLoading: Story = {
	name: "Accounts — loading",
	parameters: {
		msw: {
			handlers: [
				http.get("/api/config", () => new Promise<never>(() => undefined)),
				...mailHandlers(world),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByRole("status", { name: "Loading accounts" }),
		).toBeVisible();
	},
};

export const AccountsOauthSuccess: Story = {
	name: "Accounts — OAuth success",
	args: { url: "/settings/accounts?connected=acc-personal" },
	play: async () => {
		const canvas = within(document.body);
		await expect(
			await canvas.findByRole("heading", { name: /^Connected / }),
		).toBeVisible();
		await expect(canvas.getByText(/Access granted/)).toBeVisible();
		await userEvent.click(
			canvas.getByRole("button", { name: /Go to inbox|Continue/ }),
		);
		await waitFor(() =>
			expect(canvas.queryByText(/Access granted/)).toBeNull(),
		);
	},
};

export const AccountsOauthError: Story = {
	name: "Accounts — OAuth error",
	args: { url: "/settings/accounts?oauthError=consent_required" },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText(/admin needs to approve Remit/),
		).toBeVisible();
	},
};

export const AccountsDeleteConfirm: Story = {
	name: "Accounts — remove an account",
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Work");
		const remove = canvas.getAllByRole("button", { name: "Remove account" })[1];
		if (remove) await userEvent.click(remove);
		const dialog = within(
			await page.findByRole("dialog", { name: "Remove this account?" }),
		);
		await expect(dialog.getByText("Its mail goes from Remit.")).toBeVisible();
		await expect(dialog.getByText("alice@northwind.example")).toBeVisible();
		await expect(dialog.getByRole("button", { name: "Remove" })).toBeEnabled();
	},
};

export const AccountEdit: Story = {
	name: "Accounts — edit",
	globals: desktop,
	play: async ({ canvasElement }) => {
		const panel = within(await openEditPanel(canvasElement, 0));
		await expect(panel.getByLabelText("Display name (optional)")).toHaveValue(
			"Personal",
		);
		await expect(panel.getByLabelText("Email Address")).toHaveValue(
			"alice.tan@gmail.example",
		);
	},
};

export const AccountEditRevealPassword: Story = {
	name: "Accounts — edit, reveal password",
	globals: desktop,
	play: async ({ canvasElement }) => {
		const panel = within(await openEditPanel(canvasElement, 0));
		const password = panel.getByLabelText("Password");
		await expect(password).toHaveValue("");
		await expect(password).toHaveAttribute(
			"placeholder",
			"Leave empty to keep current",
		);
		await userEvent.type(password, "new-app-password");
		await userEvent.click(panel.getByRole("button", { name: "Show password" }));
		await expect(password).toHaveAttribute("type", "text");
		await expect(password).toHaveValue("new-app-password");
	},
};

export const AccountEditClosed: Story = {
	name: "Accounts — edit panel closed",
	globals: desktop,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Personal")).toBeVisible();
		await expect(
			page.queryByRole("dialog", { name: "Edit Account" }),
		).toBeNull();
		await expect(
			canvas.getByRole("button", { name: "Add account" }),
		).toBeVisible();
	},
};

export const AccountEditPhone: Story = {
	name: "Accounts — edit, phone",
	globals: phone,
	play: async ({ canvasElement }) => {
		const panel = await openEditPanel(canvasElement, 0);
		await expect(panel).toBeVisible();
		await expect(
			within(panel).getByLabelText("Display name (optional)"),
		).toBeVisible();
	},
};

const refusedWith = (code: string, message: string, from = world) => ({
	msw: {
		handlers: [
			http.patch("/api/accounts/:accountId", () =>
				HttpResponse.json({ code, message }, { status: 400 }),
			),
			...mailHandlers(from),
		],
	},
});

const changeServerAndSave = async (canvasElement: HTMLElement) => {
	const panel = within(await openEditPanel(canvasElement, 0));
	const [server] = panel.getAllByLabelText("Server");
	if (!server) throw new Error("no server field");
	await userEvent.clear(server);
	await userEvent.type(server, "mail.northwind.example");
	await userEvent.click(panel.getByRole("button", { name: "Save Account" }));
	return panel;
};

export const AccountEditAsksForPassword: Story = {
	name: "Accounts — edit, the password is needed",
	globals: desktop,
	parameters: refusedWith(
		"account_password_required",
		"Enter the password of this account to use another server. Nothing was saved.",
	),
	play: async ({ canvasElement }) => {
		const panel = await changeServerAndSave(canvasElement);
		await expect(
			await panel.findByText(
				"Enter the password of this account to use another server. Nothing was saved.",
			),
		).toBeVisible();
		await expect(panel.getByLabelText("Password")).toHaveFocus();
	},
};

export const AccountEditAsksForPasswordPhone: Story = {
	...AccountEditAsksForPassword,
	name: "Accounts — edit, the password is needed, phone",
	globals: phone,
};

export const AccountEditSmtpLoginOff: Story = {
	name: "Accounts — edit, sending without its own login",
	globals: desktop,
	parameters: refusedWith(
		"account_password_required",
		"Enter the password of alice@northwind.example for smtp.northwind.example. Nothing was saved.",
		mailWorld({
			accounts: [
				makeAccount({
					accountId: "acc-work",
					email: "alice@northwind.example",
					username: "alice@northwind.example",
					displayName: "Work",
					smtpHost: "smtp.northwind.example",
					smtpUsername: "sender@northwind.example",
					lastSyncAt: NOW,
				}),
			],
		}),
	),
	play: async ({ canvasElement }) => {
		const panel = within(await openEditPanel(canvasElement, 0));
		await expect(panel.getByLabelText("SMTP Password")).toBeInTheDocument();
		await userEvent.click(
			panel.getByText("Use different credentials for SMTP"),
		);
		await expect(
			panel.getByText(/Saving removes the SMTP username and password/),
		).toBeVisible();
		await userEvent.click(panel.getByRole("button", { name: "Save Account" }));
		await expect(
			await panel.findByText(/Enter the password of alice@northwind.example/),
		).toBeVisible();
		await expect(panel.getByLabelText("Password")).toHaveFocus();
		await expect(panel.queryByLabelText("SMTP Password")).toBeNull();
	},
};

export const AccountEditSmtpLoginOffPhone: Story = {
	...AccountEditSmtpLoginOff,
	name: "Accounts — edit, sending without its own login, phone",
	globals: phone,
};

export const AccountEditConnectionLost: Story = {
	name: "Accounts — edit, connection lost",
	globals: desktop,
	parameters: {
		msw: {
			handlers: [
				http.patch("/api/accounts/:accountId", () => HttpResponse.error()),
				...mailHandlers(world),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const panel = await changeServerAndSave(canvasElement);
		await expect(
			await panel.findByText(/Check your internet connection and try again/),
		).toBeVisible();
	},
};

export const AccountEditConnectionLostPhone: Story = {
	...AccountEditConnectionLost,
	name: "Accounts — edit, connection lost, phone",
	globals: phone,
};

export const AccountEditRefused: Story = {
	name: "Accounts — edit, not saved",
	globals: desktop,
	parameters: refusedWith("invalid_request", "This server can't be used."),
	play: async ({ canvasElement }) => {
		const panel = await changeServerAndSave(canvasElement);
		await expect(await panel.findByText("Nothing was saved.")).toBeVisible();
		await expect(panel.getByText("This server can't be used.")).toBeVisible();
	},
};

export const AccountEditRefusedPhone: Story = {
	...AccountEditRefused,
	name: "Accounts — edit, not saved, phone",
	globals: phone,
};

const waitingAccount = () =>
	makeAccount({
		accountId: "acc-personal",
		email: "alice.tan@gmail.example",
		displayName: "Personal",
		lastSyncAt: NOW,
		connectionState: "credentials_missing",
	});

const waiting = {
	msw: { handlers: mailHandlers(mailWorld({ accounts: [waitingAccount()] })) },
};

export const AccountWaitsForPassword: Story = {
	name: "Accounts — waits for its password",
	globals: desktop,
	parameters: waiting,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("This account needs its password."),
		).toBeVisible();
		await expect(
			canvas.getByRole("button", { name: "Enter password" }),
		).toBeVisible();
	},
};

export const AccountWaitsForPasswordPhone: Story = {
	...AccountWaitsForPassword,
	name: "Accounts — waits for its password, phone",
	globals: phone,
};

/** Changed by the story that enters its password, so no other story shows it. */
const enteredAccount = waitingAccount();

export const AccountPasswordEntered: Story = {
	name: "Accounts — gets its password, phone",
	globals: phone,
	beforeEach: () => {
		enteredAccount.connectionState = "credentials_missing";
	},
	parameters: {
		msw: {
			handlers: [
				http.patch("/api/accounts/:accountId", () => {
					enteredAccount.connectionState = "not_authenticated";
					return HttpResponse.json(enteredAccount);
				}),
				...mailHandlers(mailWorld({ accounts: [enteredAccount] })),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Enter password" }),
		);
		const panel = within(
			await page.findByRole("dialog", { name: "Edit Account" }),
		);
		const password = panel.getByLabelText("Password");
		await waitFor(() => expect(password).toHaveFocus());
		await userEvent.type(password, "new-app-password");
		await userEvent.click(panel.getByRole("button", { name: "Save Account" }));
		await waitFor(() =>
			expect(canvas.queryByText("This account needs its password.")).toBeNull(),
		);
		await expect(canvas.getByText("Personal")).toBeVisible();
	},
};

export const AccountEditNoDisplayName: Story = {
	name: "Accounts — edit, no display name",
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					accounts: [
						makeAccount({
							accountId: "acc-personal",
							email: "alice.tan@gmail.example",
							lastSyncAt: NOW,
						}),
					],
				}),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("Alice Tan")).toBeVisible();
		const panel = within(await openEditPanel(canvasElement, 0));
		const field = panel.getByLabelText("Display name (optional)");
		await expect(field).toHaveValue("");
		await expect(field).toHaveAttribute("placeholder", "Alice");
	},
};

export const DangerZone: Story = {
	name: "Danger zone",
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Personal");
		await expect(
			canvas.getByText(/erases Remit's copy of your mail/),
		).toBeInTheDocument();
		await expect(
			canvas.getByRole("button", { name: "Delete your Remit account" }),
		).toBeInTheDocument();
	},
};

export const DangerZoneConfirm: Story = {
	name: "Danger zone — confirm dialog",
	args: { authProvider: signedInAs("alice.tan@gmail.example") },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await canvas.findByText("Personal");
		await userEvent.click(
			canvas.getByRole("button", { name: "Delete your Remit account" }),
		);
		const dialog = within(
			await page.findByRole("dialog", { name: "Delete your Remit account" }),
		);
		await expect(dialog.getByText("alice.tan@gmail.example")).toBeVisible();
		await userEvent.type(
			dialog.getByLabelText(/to confirm/),
			"someone@else.example",
		);
		await userEvent.click(
			dialog.getByRole("button", { name: "Delete everything" }),
		);
		await waitFor(() =>
			expect(dialog.getByRole("alert")).toHaveTextContent(
				"That doesn't match your account email",
			),
		);
	},
};

export const AccountsUnreadable: Story = {
	name: "Accounts — unreadable",
	parameters: {
		msw: {
			handlers: [
				http.get("/api/config", () => HttpResponse.error()),
				...mailHandlers(world),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Couldn't load accounts"),
		).toBeVisible();
	},
};

export const StopSyncing: Story = {
	globals: desktop,
	parameters: {
		msw: {
			handlers: mailHandlers(
				mailWorld({
					accounts: [
						makeAccount({
							accountId: "acc-microsoft",
							authType: "oauthMicrosoft",
							syncedServices: ["Mail", "Calendar"],
							grantedScopes: [
								"https://outlook.office.com/IMAP.AccessAsUser.All",
								"https://outlook.office.com/SMTP.Send",
								"https://graph.microsoft.com/Calendars.Read",
							],
						}),
					],
				}),
			),
		},
	},
	play: async () => {
		const mail = await page.findByRole("switch", { name: "Mail" });
		await userEvent.click(mail);
		await waitFor(() => expect(mail).not.toBeChecked());
		await expect(
			page.queryByText("Stop syncing mail for this account?"),
		).toBeNull();
	},
};

export const ExportRequested: Story = {
	args: { authProvider: signedInAs("alice.tan@gmail.example") },
	globals: phone,
	parameters: {
		msw: {
			handlers: [
				http.post("/api/me/export", () =>
					HttpResponse.json({ exportId: "exp-1" }, { status: 202 }),
				),
				...mailHandlers(mailWorld()),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Delete your Remit account" }),
		);
		const dialog = within(
			await page.findByRole("dialog", { name: "Delete your Remit account" }),
		);
		await userEvent.click(
			dialog.getByRole("button", { name: "Export my data first" }),
		);
		await expect(
			await dialog.findByText(
				"Export requested. This app can't show the finished copy yet, so you can't download it here. Deleting your Remit account erases the copy too.",
			),
		).toBeVisible();
	},
};

export const ExportRefused: Story = {
	args: { authProvider: signedInAs("alice.tan@gmail.example") },
	parameters: {
		msw: {
			handlers: [
				http.post("/api/me/export", () =>
					HttpResponse.json(
						{ message: "An export is already in progress." },
						{ status: 409 },
					),
				),
				...mailHandlers(mailWorld()),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Delete your Remit account" }),
		);
		const dialog = within(
			await page.findByRole("dialog", { name: "Delete your Remit account" }),
		);
		await userEvent.click(
			dialog.getByRole("button", { name: "Export my data first" }),
		);
		await expect(
			await dialog.findByText("An export is already in progress."),
		).toBeVisible();
	},
};
