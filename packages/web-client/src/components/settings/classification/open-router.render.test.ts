import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { afterEach, describe, test } from "node:test";
import type {
	RemitImapClassificationConfigured,
	RemitImapClassificationSettings,
	RemitImapUserSettingsResponse,
} from "@remit/api-http-client/types.gen.ts";
import { ClassificationPresetId } from "@remit/domain-enums";
import { createElement, StrictMode } from "react";
import { VERIFIER_KEY } from "../../../lib/open-router";
import { noopTelemetry } from "../../../lib/telemetry";
import {
	ACCOUNT,
	mailAndCalendar,
} from "../../../mocks/story-frame/sign-in-world";
import {
	createAppRouter,
	createBrowserHistory,
	createDomHarness,
	RouterProvider,
} from "../../../test-support/browser-app";
import type { DomHarness } from "../../../test-support/dom";
import { type HttpMock, mockFetch } from "../../../test-support/http";

const PAGE = "/settings/classification";
const CONNECT = "/settings/classification-provider/openrouter";
const CODE = "made-up-code";
const VERIFIER = "made-up-verifier-of-forty-three-characters-";

const configured = (
	presetId: "Mistral" | typeof ClassificationPresetId.OpenRouter,
): RemitImapClassificationConfigured =>
	({
		state: "Configured",
		presetId,
		model: "some-model",
		baseUrl: "https://provider.example",
		enabled: true,
		dailyLimit: 500,
		usage: [
			{
				accountId: ACCOUNT,
				calls: 0,
				dailyLimit: 500,
				resetsAt: "2026-01-02T00:00:00.000Z",
				cost: { state: "NoPrice" },
			},
		],
	}) as RemitImapClassificationConfigured; // An answer without `sources`.

const settingsWith = (
	classification: RemitImapClassificationSettings,
): RemitImapUserSettingsResponse => ({
	defaultInvitationSenderChosen: false,
	classificationPresets: (
		[
			[ClassificationPresetId.OpenRouter, "OpenRouter"],
			["Mistral", "Mistral"],
		] as const
	).map(([presetId, label]) => ({
		presetId,
		label,
		group: "Hosted",
		adapterShape: "DecisionApi",
		defaultBaseUrl: "https://provider.example",
		defaultModel: "some-model",
		needsKey: true,
		price: { state: "NoPrice" },
	})),
	classification,
	spam: {
		thresholds: { state: "Set", cleanBelow: 0.4, spamAt: 0.85 },
		spamPlacement: "MoveToSpam",
		phishingPlacement: "MoveToSpam",
	},
});

let dom: DomHarness;
let http: HttpMock;
/** The address and what the tab still kept, at the moment the code was sent. */
let whenSent: { address: string; verifier: string | null } | undefined;

const open = async (
	address: string,
	{
		classification = { state: "NotConfigured" },
		refusal,
		secure = true,
	}: {
		classification?: RemitImapClassificationSettings;
		refusal?: string;
		secure?: boolean;
	} = {},
): Promise<void> => {
	Object.defineProperty(window, "isSecureContext", {
		configurable: true,
		value: secure,
	});
	http = mockFetch(({ path }) => {
		if (path === "/config")
			return {
				accounts: [mailAndCalendar({}, { outsideClassification: "NotAsked" })],
				mailboxes: [],
			};
		if (path === "/settings") return settingsWith(classification);
		if (path === CONNECT) {
			whenSent = {
				address: window.location.href,
				verifier: sessionStorage.getItem(VERIFIER_KEY),
			};
			return refusal
				? new Response(JSON.stringify({ code: refusal, message: "No" }), {
						status: 400,
						headers: { "Content-Type": "application/json" },
					})
				: settingsWith(configured(ClassificationPresetId.OpenRouter));
		}
		if (path === "/settings/classification-test")
			return {
				state: "Passed",
				latencyMs: 840,
				label: "Newsletter",
				confidence: 0.92,
			};
		return { items: [] };
	});
	window.history.replaceState(null, "", address);
	dom = createDomHarness();
	const router = createAppRouter(
		dom.queryClient,
		noopTelemetry,
		createBrowserHistory(),
	);
	dom.renderApp(
		createElement(StrictMode, null, createElement(RouterProvider, { router })),
	);
	await dom.waitFor(() => dom.text().includes("Provider"), "the settings");
};

const provider = (): string =>
	dom.selected(dom.byText("[role=combobox]", "OpenRouter"));

const close = (): void => {
	dom.close();
	http.restore();
	sessionStorage.clear();
	whenSent = undefined;
};

describe("signing in at OpenRouter", () => {
	afterEach(close);

	test("the code and the verifier are gone before the code is sent, once", async () => {
		sessionStorage.setItem(VERIFIER_KEY, VERIFIER);
		await open(`${PAGE}?code=${CODE}`);
		await dom.waitFor(
			() => http.to("/settings/classification-test").length > 0,
			"the test with the sample mail",
		);
		await dom.wait(50);

		assert.deepEqual(whenSent, {
			address: `http://localhost${PAGE}`,
			verifier: null,
		});
		assert.deepEqual(
			http.to(CONNECT).map(({ body }) => body),
			[{ code: CODE, codeVerifier: VERIFIER }],
		);
		assert.ok(dom.byText("button", "Connect again"));
		assert.doesNotMatch(dom.text(), /Test passed/);
	});

	test("a code without a verifier is not sent", async () => {
		await open(`${PAGE}?code=${CODE}`);

		assert.match(dom.text(), /This sign-in started in another window/);
		assert.equal(window.location.search, "");
		assert.equal(http.to(CONNECT).length, 0);
	});

	test("a refused code leaves the provider that was set", async () => {
		sessionStorage.setItem(VERIFIER_KEY, VERIFIER);
		await open(`${PAGE}?code=${CODE}`, {
			classification: configured("Mistral"),
			refusal: "open_router_refused",
		});
		await dom.waitFor(
			() => dom.text().includes("OpenRouter didn't accept this sign-in"),
			"the refusal",
		);

		assert.equal(provider(), "OpenRouter");
		assert.match(dom.text(), /Connecting switches from Mistral/);
		assert.equal(http.to("/settings/classification-test").length, 0);
	});

	test("a cancelled sign-in opens on OpenRouter and says nothing", async () => {
		sessionStorage.setItem(VERIFIER_KEY, VERIFIER);
		await open(PAGE, { classification: configured("Mistral") });

		assert.equal(provider(), "OpenRouter");
		assert.equal(dom.query("[role=alert], [role=status]"), null);
		assert.equal(http.to(CONNECT).length, 0);
	});

	test("on plain http the person pastes a key", async () => {
		await open(PAGE, { secure: false });

		assert.ok(dom.byText("label", "API key"));
		assert.doesNotMatch(dom.text(), /Connect OpenRouter|Base URL/);
	});

	test("an account whose Google mail waits for a yes says so", async () => {
		await open(PAGE, { classification: configured("Mistral") });

		assert.match(
			dom.text(),
			/Not sent to Mistral\. Google mail needs your yes first\./,
		);
		assert.doesNotMatch(dom.text(), /0 \/ 500 calls/);
	});
});

describe("another provider", () => {
	afterEach(close);

	const own = { ...configured("Mistral"), model: "mistral-large" };
	const fromDeployment = {
		presetId: "Deployment",
		model: "Deployment",
		baseUrl: "Deployment",
		apiKey: "Deployment",
		enabled: "Deployment",
		dailyLimit: "Deployment",
	} as const;

	for (const [answer, classification] of [
		["without `sources`", own],
		["with `sources`", { ...own, sources: fromDeployment }],
	] as const) {
		test(`opens on an answer ${answer}`, async () => {
			await open(PAGE, { classification });

			assert.equal(
				dom.query<HTMLInputElement>("input[placeholder=some-model]")?.value,
				"mistral-large",
			);
			assert.equal(dom.query<HTMLInputElement>("input[type=url]")?.value, "");
			assert.ok(dom.byText("span", "set"));
			assert.ok(dom.byText("button", "Replace"));
			assert.doesNotMatch(dom.text(), /deployment|Saved by you/);
			dom.click(dom.byText("button", "Clear"));
			await dom.waitFor(
				() =>
					dom
						.text()
						.includes(
							"Your provider and its key are deleted, and new mail gets the built-in rules.",
						),
				"the question before clearing",
			);
		});
	}
});

test("only the hash of the kept verifier is in the address of OpenRouter", async () => {
	const { openRouterSignInUrl } = await import("../../../lib/open-router");
	const url = new URL(await openRouterSignInUrl());
	const verifier = sessionStorage.getItem(VERIFIER_KEY) ?? "";

	assert.match(verifier, /^[\w-]{43}$/);
	assert.equal(url.origin + url.pathname, "https://openrouter.ai/auth");
	assert.deepEqual(Object.fromEntries(url.searchParams), {
		callback_url: `http://localhost${PAGE}`,
		code_challenge: createHash("sha256").update(verifier).digest("base64url"),
		code_challenge_method: "S256",
		key_label: "Remit",
	});
});
