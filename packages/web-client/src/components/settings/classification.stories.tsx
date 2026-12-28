import type {
	RemitImapClassificationConfigured,
	RemitImapClassificationPreset,
	RemitImapClassificationSettings,
	RemitImapClassificationTestResponse,
	RemitImapClassificationUsage,
	RemitImapUpdateAccountInput,
	RemitImapUpdateUserSettingsInput,
	RemitImapUserSettingsResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	ClassificationFailureKind,
	ClassificationPresetId,
	ClassificationUnrunnableReason,
} from "@remit/domain-enums";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { defaultScheduler, notifyManager } from "@tanstack/react-query";
import { type HttpHandler, HttpResponse, http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import { VERIFIER_KEY } from "../../lib/open-router";
import { AppStory } from "../../mocks/story-frame/AppStory";
import { mailHandlers } from "../../mocks/story-frame/mail-handlers";
import {
	DAY,
	mailWorld,
	NOW,
	PERSONAL,
	WORK,
} from "../../mocks/story-frame/mail-world";
import { googleSignIn } from "../../mocks/story-frame/sign-in-world";

const PRESETS: RemitImapClassificationPreset[] = [
	{
		presetId: ClassificationPresetId.OpenRouter,
		label: "OpenRouter",
		group: "Hosted",
		adapterShape: "DecisionApi",
		defaultBaseUrl: "https://openrouter.ai/api",
		defaultModel: "typesafe/jev-1.14",
		needsKey: true,
		price: { state: "Priced", currency: "USD", perMillionInputTokens: 0.042 },
	},
	{
		presetId: "Jev",
		label: "Jev",
		group: "Hosted",
		adapterShape: "DecisionApi",
		defaultBaseUrl: "https://api.jev.dev/v1",
		defaultModel: "jev-mail-1",
		needsKey: true,
		price: { state: "Priced", currency: "USD", perMillionInputTokens: 0.05 },
	},
	{
		presetId: "Mistral",
		label: "Mistral",
		group: "Hosted",
		adapterShape: "ChatJsonSchema",
		defaultBaseUrl: "https://api.mistral.ai/v1",
		defaultModel: "mistral-small-latest",
		needsKey: true,
		price: { state: "Priced", currency: "USD", perMillionInputTokens: 0.1 },
	},
	{
		presetId: "OpenAiCompatible",
		label: "OpenAI-compatible",
		group: "Custom",
		adapterShape: "ChatJsonSchema",
		defaultModel: "gpt-4o-mini",
		needsKey: true,
		price: { state: "NoPrice" },
	},
	{
		presetId: "Local",
		label: "Local",
		group: "Local",
		adapterShape: "ChatJsonSchema",
		defaultBaseUrl: "http://localhost:8080",
		defaultModel: "llama3.1:8b",
		needsKey: false,
		price: { state: "NoPrice" },
	},
];

const RESETS_AT = new Date(NOW + DAY)
	.toISOString()
	.replace(/T.*$/, "T00:00:00.000Z");

const pricedUsage = (
	accountId: string,
	calls: number,
	dailyLimit = 500,
): RemitImapClassificationUsage => ({
	accountId,
	calls,
	dailyLimit,
	resetsAt: RESETS_AT,
	cost: {
		state: "Priced",
		currency: "USD",
		amount: (calls * 1500 * 0.1) / 1_000_000,
	},
});

const localUsage = (
	accountId: string,
	calls: number,
): RemitImapClassificationUsage => ({
	accountId,
	calls,
	dailyLimit: 500,
	resetsAt: RESETS_AT,
	cost: { state: "NoPrice" },
});

const mistral: RemitImapClassificationConfigured = {
	state: "Configured",
	presetId: "Mistral",
	model: "mistral-small-latest",
	baseUrl: "https://api.mistral.ai/v1",
	enabled: false,
	dailyLimit: 500,
	usage: [pricedUsage(PERSONAL, 0), pricedUsage(WORK, 0)],
};

const mistralOn: RemitImapClassificationConfigured = {
	...mistral,
	enabled: true,
	usage: [pricedUsage(PERSONAL, 142), pricedUsage(WORK, 246)],
};

const mistralCapped: RemitImapClassificationConfigured = {
	...mistral,
	enabled: true,
	usage: [pricedUsage(PERSONAL, 212), pricedUsage(WORK, 500)],
};

const local: RemitImapClassificationConfigured = {
	state: "Configured",
	presetId: "Local",
	model: "llama3.1:8b",
	baseUrl: "http://gpu-box.lan:11434/v1",
	enabled: true,
	dailyLimit: 500,
	usage: [localUsage(PERSONAL, 31), localUsage(WORK, 12)],
};

const unrunnableNoApiKey: RemitImapClassificationSettings = {
	state: "Unrunnable",
	presetId: "Mistral",
	reason: ClassificationUnrunnableReason.NoApiKey,
};

const passed: RemitImapClassificationTestResponse = {
	state: "Passed",
	latencyMs: 840,
	label: "Newsletter",
	confidence: 0.92,
};

const rejectedKey: RemitImapClassificationTestResponse = {
	state: "Failed",
	latencyMs: 312,
	status: 401,
	kind: "Unauthorized",
	field: "ApiKey",
	fix: "Mistral rejected the API key. Replace the key, save, and test again.",
};

const openRouterOn: RemitImapClassificationConfigured = {
	...mistralOn,
	presetId: ClassificationPresetId.OpenRouter,
	model: "typesafe/jev-1.14",
	baseUrl: "https://openrouter.ai/api",
	usage: [pricedUsage(PERSONAL, 0), pricedUsage(WORK, 0)],
};

const noCredit = {
	state: "Failed",
	latencyMs: 280,
	status: 402,
	kind: ClassificationFailureKind.NoCredit,
	fix: "Add credit at the provider, then test again.",
} satisfies RemitImapClassificationTestResponse;

type TestAnswer = RemitImapClassificationTestResponse | "hold";

const plainWorld = mailWorld();

/** Personal signs in with Google, and its mail waits for a yes. */
const waitsForYes = () =>
	mailWorld({
		accounts: plainWorld.accounts.map((account) =>
			account.accountId === PERSONAL
				? {
						...account,
						signIn: googleSignIn({ outsideClassification: "NotAsked" }),
					}
				: account,
		),
	});

const settingsHandlers = (
	initial: RemitImapClassificationSettings,
	answer: TestAnswer = passed,
	connecting: "stores a key" | "hold" | "open_router_refused" = "stores a key",
	world = plainWorld,
): HttpHandler[] => {
	let classification = initial;
	const settings = (): RemitImapUserSettingsResponse => ({
		defaultInvitationSenderChosen: false,
		classificationPresets: PRESETS,
		classification,
		spam: {
			thresholds: { state: "Set", cleanBelow: 0.4, spamAt: 0.85 },
			spamPlacement: "MoveToSpam",
			phishingPlacement: "MoveToSpam",
		},
	});
	return [
		http.get("/api/settings", () => HttpResponse.json(settings())),
		http.patch("/api/settings", async ({ request }) => {
			const body = (await request.json()) as RemitImapUpdateUserSettingsInput;
			if (
				classification.state === "Configured" &&
				body.classificationApiKey === undefined &&
				body.classificationBaseUrl
			) {
				return HttpResponse.json(
					{
						code: "classification_api_key_required",
						message:
							"classificationApiKey is required for Mistral: no key is saved for this base URL",
					},
					{ status: 400 },
				);
			}
			const presetId =
				body.classificationPresetId ??
				(classification.state === "Configured"
					? classification.presetId
					: "Mistral");
			const previous =
				classification.state === "Configured" ? classification : mistral;
			classification = {
				...previous,
				presetId,
				model: body.classificationModel ?? previous.model,
				baseUrl: body.classificationBaseUrl ?? previous.baseUrl,
				enabled: body.classificationEnabled ?? previous.enabled,
				dailyLimit: body.classificationDailyLimit ?? previous.dailyLimit,
				usage: previous.usage.map((usage) => ({
					...usage,
					dailyLimit: body.classificationDailyLimit ?? usage.dailyLimit,
				})),
			};
			return HttpResponse.json(settings());
		}),
		http.delete("/api/settings/classification-provider", () => {
			classification = { state: "NotConfigured" };
			return HttpResponse.json(settings());
		}),
		http.post("/api/settings/classification-provider/openrouter", () => {
			if (connecting === "hold") return new Promise<never>(() => undefined);
			if (connecting === "open_router_refused")
				return HttpResponse.json(
					{ code: connecting, message: "OpenRouter refused the code." },
					{ status: 400 },
				);
			classification = openRouterOn;
			return HttpResponse.json(settings());
		}),
		http.post("/api/settings/classification-test", () =>
			answer === "hold"
				? new Promise<never>(() => undefined)
				: HttpResponse.json(answer),
		),
		http.patch("/api/accounts/:accountId", async ({ params, request }) => {
			const { outsideClassification } =
				(await request.json()) as RemitImapUpdateAccountInput;
			const account = world.accounts.find(
				({ accountId }) => accountId === params.accountId,
			);
			if (!account?.signIn || !outsideClassification)
				return new HttpResponse(null, { status: 400 });
			account.signIn = { ...account.signIn, outsideClassification };
			return HttpResponse.json(account);
		}),
		...mailHandlers(world),
	];
};

const meta = {
	title: "Playground/Shipped/Settings/Mail classification",
	component: AppStory,
	args: { url: "/settings/classification" },
	parameters: {
		layout: "fullscreen",
		msw: { handlers: settingsHandlers({ state: "NotConfigured" }) },
	},
	globals: { viewport: { value: "mobile", isRotated: false } },
} satisfies Meta<typeof AppStory>;
export default meta;

type Story = StoryObj<typeof meta>;

const useTheModel = (canvasElement: HTMLElement) =>
	within(canvasElement).findByRole("switch", { name: "Use the model" });

const sendPersonalMail = (canvasElement: HTMLElement) =>
	within(canvasElement).findByRole("switch", {
		name: /^Send mail of .+ to Mistral$/,
	});

const pickProvider = async (canvasElement: HTMLElement, name: string) => {
	await userEvent.click(
		await within(canvasElement).findByRole("combobox", { name: "Provider" }),
	);
	await userEvent.click(await screen.findByRole("option", { name }));
};

/** This tab went to OpenRouter and came back with this address. */
const backFromOpenRouter = (
	query = "",
): Pick<Story, "args" | "beforeEach"> => ({
	args: { url: `/settings/classification${query}` },
	beforeEach: () => {
		sessionStorage.setItem(VERIFIER_KEY, "made-up-verifier");
		return () => sessionStorage.removeItem(VERIFIER_KEY);
	},
});

export const OpenRouterNotConnected: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const connect = await canvas.findByRole("button", {
			name: "Connect OpenRouter",
		});
		await expect(connect).toHaveAccessibleDescription(
			"New mail goes to OpenRouter, and you pay OpenRouter. $0.042 per million input tokens.",
		);
		await expect(canvas.queryByLabelText("Model")).toBeNull();
		await expect(canvas.queryByLabelText("API key")).toBeNull();
	},
};

export const OpenRouterComingBack: Story = {
	...backFromOpenRouter("?code=made-up-code"),
	parameters: {
		msw: {
			handlers: settingsHandlers({ state: "NotConfigured" }, passed, "hold"),
		},
	},
	play: async ({ canvasElement }) => {
		const connecting = await within(canvasElement).findByRole("button", {
			name: "Connecting…",
		});
		await expect(connecting).toHaveAttribute("aria-busy", "true");
		await waitFor(() => expect(connecting).toHaveFocus());
	},
};

export const OpenRouterConnected: Story = {
	...backFromOpenRouter("?code=made-up-code"),
	parameters: {
		msw: {
			handlers: settingsHandlers(
				{ state: "NotConfigured" },
				passed,
				"stores a key",
				waitsForYes(),
			),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const account = await canvas.findByText("connected");
		await waitFor(() => expect(account).toHaveFocus());
		await expect(await useTheModel(canvasElement)).toBeChecked();
		await expect(
			canvas.getByText(
				"Not sent to OpenRouter. Google mail needs your yes first.",
			),
		).toBeVisible();
		await expect(canvas.queryByRole("status")).toBeNull();
		await expect(canvas.queryByRole("alert")).toBeNull();
	},
};

export const OpenRouterConnectedDesktop: Story = {
	...OpenRouterConnected,
	globals: { viewport: { value: "desktop", isRotated: false } },
};

export const OpenRouterNoCredit: Story = {
	...backFromOpenRouter("?code=made-up-code"),
	parameters: {
		msw: { handlers: settingsHandlers({ state: "NotConfigured" }, noCredit) },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText(
				"Connected, but your OpenRouter account has no credit",
			),
		).toBeVisible();
		await expect(
			canvas.getByRole("link", { name: "Add credit" }),
		).toHaveAttribute("href", "https://openrouter.ai/settings/credits");
	},
};

export const OpenRouterRefusedWithAnotherProvider: Story = {
	...backFromOpenRouter("?code=made-up-code"),
	parameters: {
		msw: {
			handlers: settingsHandlers(mistralCapped, passed, "open_router_refused"),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("OpenRouter didn't accept this sign-in"),
		).toBeVisible();
		await expect(canvas.getAllByRole("alert")).toHaveLength(1);
		await expect(
			canvas.getByText(/^Connecting switches from Mistral/),
		).toBeVisible();
		await expect(
			canvas.getByRole("button", { name: "Connect OpenRouter" }),
		).toHaveAccessibleDescription(/didn't accept this sign-in/);
	},
};

export const OpenRouterOtherWindow: Story = {
	args: { url: "/settings/classification?code=made-up-code" },
	play: async ({ canvasElement }) => {
		await expect(
			await within(canvasElement).findByText(
				"This sign-in started in another window",
			),
		).toBeVisible();
	},
};

export const OpenRouterKeyRefused: Story = {
	parameters: {
		msw: { handlers: settingsHandlers(openRouterOn, rejectedKey) },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Test connection" }),
		);
		await expect(
			await canvas.findByText("OpenRouter no longer accepts Remit's key"),
		).toBeVisible();
		await expect(canvas.getByText("key refused")).toBeVisible();
	},
};

export const OpenRouterDisconnect: Story = {
	parameters: { msw: { handlers: settingsHandlers(openRouterOn) } },
	// The screen gets the new settings only after the answer to Disconnect.
	beforeEach: () => {
		notifyManager.setScheduler((notify) => setTimeout(notify, 50));
		return () => notifyManager.setScheduler(defaultScheduler);
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Disconnect" }),
		);
		await expect(
			await canvas.findByText(/^Disconnect OpenRouter\?/),
		).toBeVisible();
		await userEvent.click(canvas.getByRole("button", { name: "Disconnect" }));
		const connect = await canvas.findByRole("button", {
			name: "Connect OpenRouter",
		});
		await waitFor(() => expect(connect).toHaveFocus());
	},
};

export const OpenRouterOnPlainHttp: Story = {
	beforeEach: () => {
		Object.defineProperty(window, "isSecureContext", {
			configurable: true,
			value: false,
		});
		return () => {
			Reflect.deleteProperty(window, "isSecureContext");
		};
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByLabelText("API key")).toBeVisible();
		await expect(canvas.queryByLabelText("Base URL")).toBeNull();
		await expect(
			canvas.getByRole("link", { name: "Make a key at OpenRouter" }),
		).toHaveAttribute("href", "https://openrouter.ai/settings/keys");
	},
};

export const NotConfigured: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const toggle = await useTheModel(canvasElement);
		await expect(toggle).toHaveAttribute("aria-disabled", "true");
		await expect(toggle).toHaveAttribute("aria-checked", "false");
		await expect(
			canvas.getByText(/Set up a provider below first/),
		).toBeVisible();
		await pickProvider(canvasElement, "Mistral");
		await userEvent.click(canvas.getByRole("button", { name: "Save" }));
		await expect(canvas.getByLabelText("API key")).toHaveFocus();
		await expect(canvas.getByText("Paste an API key")).toBeVisible();
	},
};

export const KeySavedDisabled: Story = {
	parameters: { msw: { handlers: settingsHandlers(mistral) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("set")).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Replace" })).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Clear" })).toBeVisible();
		await userEvent.click(
			canvas.getByRole("button", { name: "Test connection" }),
		);
		await expect(
			await canvas.findByText("Test passed in 840 ms"),
		).toBeVisible();
	},
};

export const NewAddressNeedsKey: Story = {
	parameters: {
		msw: {
			handlers: settingsHandlers({ ...mistral, model: "mistral-large-latest" }),
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByLabelText("Model")).toHaveValue(
			"mistral-large-latest",
		);
		const baseUrl = canvas.getByLabelText("Base URL");
		await expect(baseUrl).toHaveValue("");
		await userEvent.type(baseUrl, "https://proxy.example.com/v1");
		await userEvent.click(canvas.getByRole("button", { name: "Save" }));
		await expect(await canvas.findByText("Paste an API key")).toBeVisible();
		await expect(canvas.getByLabelText("New API key")).toHaveFocus();
	},
};

export const UnrunnableNoApiKey: Story = {
	parameters: { msw: { handlers: settingsHandlers(unrunnableNoApiKey) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Classification cannot run without an API key"),
		).toBeVisible();
		await expect(await useTheModel(canvasElement)).toHaveAttribute(
			"aria-disabled",
			"true",
		);
		await expect(canvas.getByLabelText("Provider")).toHaveTextContent(
			"Mistral",
		);
	},
};

export const TestRunning: Story = {
	parameters: { msw: { handlers: settingsHandlers(mistral, "hold") } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Test connection" }),
		);
		const button = await canvas.findByRole("button", { name: "Testing…" });
		await expect(button).toHaveAttribute("aria-busy", "true");
		await expect(
			canvas.getByText("Sending one sample message to Mistral"),
		).toBeVisible();
	},
};

export const TestConnectionError: Story = {
	parameters: { msw: { handlers: settingsHandlers(mistral, rejectedKey) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Test connection" }),
		);
		const alert = await canvas.findByText("Test failed after 312 ms: 401");
		await expect(alert.closest("[role=alert]")).not.toBeNull();
		await expect(
			canvas.getByText(/Mistral rejected the API key/),
		).toBeVisible();
		await expect(
			canvas.getByRole("button", { name: "Replace" }),
		).toHaveAttribute("aria-invalid", "true");
		await expect(
			canvas.getByRole("link", { name: "Report an issue" }),
		).toBeVisible();
	},
};

export const ReplacingKey: Story = {
	parameters: { msw: { handlers: settingsHandlers(mistral) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Replace" }),
		);
		await waitFor(() =>
			expect(canvas.getByLabelText("New API key")).toHaveFocus(),
		);
		await userEvent.keyboard("{Escape}");
		await waitFor(() =>
			expect(canvas.getByRole("button", { name: "Replace" })).toHaveFocus(),
		);
		await userEvent.click(canvas.getByRole("button", { name: "Replace" }));
	},
};

export const ClearKeyConfirm: Story = {
	parameters: {
		msw: { handlers: settingsHandlers({ ...mistral, enabled: true }) },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await userEvent.click(await canvas.findByRole("button", { name: "Clear" }));
		await expect(
			await canvas.findByText(
				"Clear the provider settings? Your provider and its key are deleted, and new mail gets the built-in rules.",
			),
		).toBeVisible();
		await expect(canvas.getByRole("button", { name: "Cancel" })).toHaveFocus();
		await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
		await waitFor(() =>
			expect(canvas.queryByRole("button", { name: "Clear" })).toBeNull(),
		);
		const useModel = await useTheModel(canvasElement);
		await waitFor(() =>
			expect(useModel).toHaveAttribute("aria-disabled", "true"),
		);
		await expect(
			canvas.getByText(/Set up a provider below first/),
		).toBeVisible();
	},
};

export const LocalProvider: Story = {
	parameters: { msw: { handlers: settingsHandlers(local) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByLabelText("Base URL")).toHaveValue(
			"http://gpu-box.lan:11434/v1",
		);
		await expect(canvas.queryByLabelText("API key")).toBeNull();
		await expect(canvas.queryByText("set")).toBeNull();
		await expect(canvas.getAllByText("no price, self-hosted")).toHaveLength(2);
	},
};

export const LocalProviderDefaultBaseUrl: Story = {
	parameters: {
		msw: { handlers: settingsHandlers({ state: "NotConfigured" }) },
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await pickProvider(canvasElement, "Local");
		const baseUrl = await canvas.findByLabelText("Base URL");
		await expect(baseUrl).toHaveValue("");
		await expect(baseUrl).toHaveAttribute(
			"placeholder",
			"http://localhost:8080",
		);
	},
};

export const EnabledHealthy: Story = {
	parameters: { msw: { handlers: settingsHandlers(mistralOn) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("142 / 500 calls")).toBeVisible();
		await expect(canvas.getByText("on")).toBeVisible();
		await expect(canvas.getByText("about $0.02")).toBeVisible();
		await expect(canvas.getByText("246 / 500 calls")).toBeVisible();
		await expect(canvas.getByText("about $0.04")).toBeVisible();
		await expect(
			canvas.getByLabelText("Calls per account per day"),
		).toHaveValue("500");
		await expect(canvas.queryByText("cap reached")).toBeNull();
	},
};

export const EnabledHealthyDesktop: Story = {
	...EnabledHealthy,
	globals: { viewport: { value: "desktop", isRotated: false } },
};

export const CapReached: Story = {
	parameters: { msw: { handlers: settingsHandlers(mistralCapped) } },
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(await canvas.findByText("cap reached")).toBeVisible();
		const banner = await canvas.findByText(
			"Work reached the daily limit of 500 calls",
		);
		await expect(banner.closest("[role=alert]")).not.toBeNull();
		await expect(canvas.getByText("500 / 500 calls")).toBeVisible();
		await expect(canvas.getByText(/limit reached/)).toBeVisible();
		await userEvent.click(
			canvas.getByRole("button", { name: "Raise the limit" }),
		);
		const limit = canvas.getByLabelText("Calls per account per day");
		await expect(limit).toHaveFocus();
		await userEvent.keyboard("0");
		await userEvent.click(canvas.getByRole("button", { name: "Save limit" }));
		await expect(
			canvas.getByText("Enter a whole number of 1 or more."),
		).toBeVisible();
		await userEvent.clear(limit);
		await userEvent.type(limit, "1000");
		await userEvent.click(canvas.getByRole("button", { name: "Save limit" }));
		await waitFor(() => expect(canvas.queryByText("cap reached")).toBeNull());
		await expect(canvas.getByText("500 / 1000 calls")).toBeVisible();
	},
};

export const Forbidden: Story = {
	parameters: {
		msw: {
			handlers: [
				http.get("/api/settings", () =>
					HttpResponse.json(
						{ code: "forbidden", message: "Forbidden" },
						{ status: 403 },
					),
				),
				...mailHandlers(mailWorld()),
			],
		},
	},
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		await expect(
			await canvas.findByText("Mail classification settings did not load"),
		).toBeVisible();
		await expect(
			canvas.queryByRole("alertdialog", { name: "You're signed out" }),
		).toBeNull();
	},
};

const withoutYes = () => ({
	msw: {
		handlers: settingsHandlers(
			mistralOn,
			passed,
			"stores a key",
			waitsForYes(),
		),
	},
});

/** Some sign-ins need a yes before their mail goes to the service. */
export const NeedsYes: Story = {
	parameters: withoutYes(),
	play: async ({ canvasElement }) => {
		await expect(await sendPersonalMail(canvasElement)).not.toBeChecked();
	},
};

export const AskedForYes: Story = {
	parameters: withoutYes(),
	play: async ({ canvasElement }) => {
		await userEvent.click(await sendPersonalMail(canvasElement));
		await expect(
			await screen.findByRole("dialog", {
				name: "May Mistral help sort your mail?",
			}),
		).toBeVisible();
	},
};

export const AskedForYesDesktop: Story = {
	...AskedForYes,
	parameters: withoutYes(),
	globals: { viewport: { value: "desktop", isRotated: false } },
};

export const SaidYes: Story = {
	parameters: withoutYes(),
	play: async ({ canvasElement }) => {
		const toggle = await sendPersonalMail(canvasElement);
		await userEvent.click(toggle);
		await userEvent.click(
			await screen.findByRole("button", { name: "Yes, send it" }),
		);
		await waitFor(() => expect(toggle).toBeChecked());
	},
};

export const SaidYesDesktop: Story = {
	...SaidYes,
	parameters: withoutYes(),
	globals: { viewport: { value: "desktop", isRotated: false } },
};

/** An address of one's own is no company, so the question says the address. */
export const AskedForYesOwnAddress: Story = {
	parameters: {
		msw: {
			handlers: settingsHandlers(local, passed, "stores a key", waitsForYes()),
		},
	},
	play: async ({ canvasElement }) => {
		await userEvent.click(
			await within(canvasElement).findByRole("switch", {
				name: /^Send mail of /,
			}),
		);
		await expect(
			await screen.findByText("It runs at gpu-box.lan:11434."),
		).toBeVisible();
	},
};
