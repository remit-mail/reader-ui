import assert from "node:assert/strict";
import { afterEach, describe, test } from "node:test";
import type {
	RemitImapAccountResponse,
	RemitImapCalendarResponse,
	RemitImapClassificationConfigured,
	RemitImapOutsideClassification,
} from "@remit/api-http-client/types.gen.ts";
import { createElement } from "react";
import { noopTelemetry } from "../../lib/telemetry";
import {
	GOOGLE_CALENDARS,
	mailAndCalendar,
	NORTHWIND,
} from "../../mocks/story-frame/sign-in-world";
import {
	createAppRouter,
	createDomHarness,
	createMemoryHistory,
	RouterProvider,
} from "../../test-support/browser-app";
import type { DomHarness } from "../../test-support/dom";
import {
	makeConfig,
	makeSidebar,
	makeUserSettings,
} from "../../test-support/fixtures";
import {
	type HttpCall,
	type HttpMock,
	mockFetch,
} from "../../test-support/http";

const SERVICE = "https://sorting.example/v1";

let dom: DomHarness;
let http: HttpMock;

afterEach(() => {
	dom.close();
	http.restore();
});

/** Opens a settings page. `patch` answers a change, and says so when it refuses. */
const open = async (
	page: string,
	{
		account,
		calendars = [],
		patch,
	}: {
		account: () => RemitImapAccountResponse;
		calendars?: RemitImapCalendarResponse[];
		patch: (call: HttpCall) => unknown;
	},
) => {
	const classification: RemitImapClassificationConfigured = {
		state: "Configured",
		presetId: "Mistral",
		model: "some-model",
		baseUrl: SERVICE,
		enabled: true,
		dailyLimit: 500,
		usage: [
			{
				accountId: account().accountId,
				calls: 12,
				dailyLimit: 500,
				resetsAt: "2026-01-02T00:00:00.000Z",
				cost: { state: "NoPrice" },
			},
		],
	};
	http = mockFetch((call) => {
		if (call.method === "PATCH") return patch(call);
		if (call.path === "/config") return makeConfig([account()]);
		if (call.path === "/sidebar") return makeSidebar([]);
		if (call.path === "/calendars") return { items: calendars };
		if (call.path === "/settings")
			return {
				...makeUserSettings(),
				classification,
				classificationPresets: [
					{
						presetId: "Mistral",
						label: "Mistral",
						group: "Hosted",
						adapterShape: "ChatJsonSchema",
						defaultBaseUrl: SERVICE,
						defaultModel: "some-model",
						needsKey: true,
						price: { state: "NoPrice" },
					},
				],
			};
		return { items: [] };
	});
	dom = createDomHarness();
	const router = createAppRouter(
		dom.queryClient,
		noopTelemetry,
		createMemoryHistory({ initialEntries: [page] }),
	);
	dom.renderApp(createElement(RouterProvider, { router }));
};

const changes = () =>
	http.calls.filter(({ method }) => method === "PATCH").map(({ body }) => body);

const refusal = (code: string, message: string) =>
	new Response(JSON.stringify({ code, message }), {
		status: 400,
		headers: { "Content-Type": "application/json" },
	});

describe("the yes to the sorting service", () => {
	const openWith = async (
		first: RemitImapOutsideClassification,
		refuse?: Response,
	) => {
		let answer = first;
		await open("/settings/classification", {
			account: () =>
				mailAndCalendar(
					{ displayName: "Alice" },
					{ name: NORTHWIND.name, outsideClassification: answer },
				),
			patch: ({ body }) => {
				if (refuse) return refuse;
				answer = body?.outsideClassification as typeof answer;
				return {};
			},
		});
		await dom.waitFor(() => toggle() !== null, "the switch");
	};
	const toggle = () =>
		dom.query("[aria-label='Send mail of Alice to Mistral']");
	const isOn = () => toggle()?.getAttribute("aria-checked") === "true";
	const pressInQuestion = (text: string) => {
		const button = [...document.querySelectorAll("button")].find(
			(it) => it.textContent === text,
		);
		assert.ok(button, text);
		dom.click(button);
	};

	test("goes to the server with the address that the person saw", async () => {
		await openWith("NotAsked");
		assert.match(dom.text(), /Northwind mail needs your yes first/);
		dom.click(toggle() as Element);
		pressInQuestion("Yes, send it");
		await dom.waitFor(isOn, "the yes");
		assert.deepEqual(changes(), [
			{
				outsideClassification: "Allowed",
				outsideClassificationBaseUrl: SERVICE,
			},
		]);
	});

	test("is not given by a no", async () => {
		await openWith("NotAsked");
		dom.click(toggle() as Element);
		pressInQuestion("No, keep it in Remit");
		await dom.flush();
		assert.deepEqual(changes(), []);
		assert.equal(isOn(), false);
	});

	test("is taken back at once", async () => {
		await openWith("Allowed");
		dom.click(toggle() as Element);
		await dom.waitFor(() => !isOn(), "the no");
		assert.deepEqual(changes(), [
			{
				outsideClassification: "Refused",
				outsideClassificationBaseUrl: SERVICE,
			},
		]);
	});

	test("says why it wasn't saved, and reads the service again", async () => {
		await openWith(
			"NotAsked",
			refusal("classification_service_changed", "Another service is set."),
		);
		dom.click(toggle() as Element);
		const reads = http.to("/settings").length;
		pressInQuestion("Yes, send it");
		await dom.waitFor(
			() => dom.text().includes("Your answer was not saved"),
			"the message",
		);
		assert.match(dom.text(), /Another service is set\./);
		assert.equal(isOn(), false);
		assert.equal(http.to("/settings").length, reads + 1);
	});
});

describe("the settings of a connected calendar", () => {
	const openCalendars = async (
		overrides: Partial<RemitImapCalendarResponse>,
		syncedServices: RemitImapAccountResponse["syncedServices"] = [
			"Mail",
			"Calendar",
		],
	) => {
		const calendar = { ...GOOGLE_CALENDARS[0], ...overrides };
		await open("/settings/calendars", {
			account: () => mailAndCalendar({ syncedServices }),
			calendars: [calendar],
			patch: ({ body }) => Object.assign(calendar, body),
		});
		await dom.waitFor(
			() => card() !== null && dom.text().includes("From alice"),
			"the calendar",
		);
	};
	const card = () => dom.query("[role=region]");
	const buttons = () =>
		[...(card()?.querySelectorAll("button") ?? [])].map((it) => it.textContent);

	test("offer nothing that the server refuses", async () => {
		await openCalendars({});
		assert.deepEqual(buttons(), ["Turn off", "Save changes"]);
		assert.doesNotMatch(card()?.textContent ?? "", /Time zone/);
		assert.equal(http.to("/feed").length, 0);
	});

	test("turn on a calendar that is hidden at its provider", async () => {
		await openCalendars({ subscriptionEnabled: false });
		assert.match(card()?.textContent ?? "", /Its events don't show in Remit/);
		dom.click(dom.byText("[role=region] button", "Turn on"));
		await dom.waitFor(() => buttons().includes("Turn off"), "it is on");
		assert.deepEqual(changes(), [{ subscriptionEnabled: true }]);
	});

	test("send a new name without the time zone", async () => {
		await openCalendars({});
		dom.type(dom.query("[role=region] input") as Element, "Home");
		dom.click(dom.byText("[role=region] button", "Save changes"));
		await dom.waitFor(() => changes().length > 0, "the save");
		assert.deepEqual(changes(), [{ displayName: "Home" }]);
	});

	test("have no switch while the calendar of the account is off", async () => {
		await openCalendars({}, ["Mail"]);
		assert.deepEqual(buttons(), ["Save changes"]);
		assert.match(card()?.textContent ?? "", /turn that on in Accounts/);
	});
});
