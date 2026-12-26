import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { useQuery } from "@tanstack/react-query";
import { createElement } from "react";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { makeAccount } from "../../test-support/fixtures";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { AccountItem } from "./AccountItem";

const CONSENT_URL = "http://localhost/#microsoft-consent";
const MAIL_SCOPES = [
	"https://outlook.office.com/IMAP.AccessAsUser.All",
	"https://outlook.office.com/SMTP.Send",
];
const BOTH_SCOPES = [
	...MAIL_SCOPES,
	"https://graph.microsoft.com/Calendars.Read",
];
const REFUSAL = "The mail server refused the change. Try again later.";

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
	window.location.hash = "";
});

const outlook = (
	overrides: Partial<RemitImapAccountResponse> = {},
): RemitImapAccountResponse =>
	makeAccount({
		accountId: "acc-1",
		authType: "oauthMicrosoft",
		syncedServices: ["Mail"],
		grantedScopes: BOTH_SCOPES,
		...overrides,
	});

type Patch = (call: HttpCall) => unknown;

const hang: Patch = () => new Promise(() => {});

const Screen = ({ onRemoveAccount }: { onRemoveAccount: () => void }) => {
	const { data } = useQuery(configOperationsGetConfigOptions());
	const account = data?.accounts[0];
	if (!account) return null;
	return createElement(AccountItem, {
		account,
		providers: [],
		calendars: [],
		reconnecting: false,
		onReconnect: () => {},
		onSignIn: () => {},
		onEdit: () => {},
		onChooseCalendars: () => {},
		onRemove: onRemoveAccount,
	});
};

const mount = async (
	initial: RemitImapAccountResponse,
	patch: Patch = hang,
	onRemoveAccount: () => void = () => {},
): Promise<DomHarness> => {
	let stored = initial;
	http = mockFetch((call) => {
		if (call.path.endsWith("/config")) return { accounts: [stored] };
		if (call.path.endsWith("/oauth/microsoft/start")) {
			return { authorizationUrl: CONSENT_URL };
		}
		if (call.method === "PATCH") {
			const answer = patch(call);
			if (answer !== undefined) return answer;
			stored = { ...stored, ...call.body };
			return stored;
		}
		return {};
	});
	const mounted = createDomHarness();
	harness = mounted;
	mounted.renderApp(createElement(Screen, { onRemoveAccount }));
	await mounted.waitFor(
		() => (http?.to("/config").length ?? 0) > 0,
		"the account to load",
	);
	await mounted.wait(10);
	return mounted;
};

const switchFor = (mounted: DomHarness, name: string): HTMLElement => {
	const row = mounted
		.queryAll<HTMLLabelElement>("fieldset label")
		.find((label) => label.textContent?.toLowerCase() === name)
		?.closest("div")?.parentElement;
	const found = row?.querySelector<HTMLElement>("[role=switch]");
	assert.ok(found, `expected a switch for ${name}`);
	return found;
};

const checked = (mounted: DomHarness, name: string): string | null =>
	switchFor(mounted, name).getAttribute("aria-checked");

const held = (mounted: DomHarness, name: string): boolean =>
	switchFor(mounted, name).getAttribute("aria-disabled") === "true";

const patches = (): HttpCall[] =>
	(http?.calls ?? []).filter((call) => call.method === "PATCH");

describe("AccountServices", () => {
	it("renders no switches for an IMAP account", async () => {
		const mounted = await mount(
			outlook({ authType: "password", grantedScopes: [] }),
		);
		assert.equal(mounted.queryAll('[role="switch"]').length, 0);
	});

	it("shows each switch in the state the server holds", async () => {
		const mounted = await mount(outlook());
		assert.equal(checked(mounted, "mail"), "true");
		assert.equal(checked(mounted, "calendar"), "false");
	});

	it("says that Microsoft events don't show: on, off and before they are added", async () => {
		for (const account of [
			outlook({ syncedServices: ["Mail", "Calendar"] }),
			outlook(),
			outlook({ grantedScopes: MAIL_SCOPES }),
		]) {
			const mounted = await mount(account);
			assert.match(mounted.text(), /Remit doesn't show Microsoft events yet\./);
			assert.doesNotMatch(mounted.text(), /your events/i);
			mounted.close();
			http?.restore();
		}
	});

	it("saves calendar on and settles on the value the server returns", async () => {
		const mounted = await mount(outlook(), () => undefined);

		mounted.click(switchFor(mounted, "calendar"));
		await mounted.waitFor(
			() => (http?.to("/config").length ?? 0) >= 2,
			"the refetch after the save",
		);
		await mounted.flush();

		assert.deepEqual(patches()[0]?.body, {
			syncedServices: ["Mail", "Calendar"],
		});
		assert.equal(checked(mounted, "calendar"), "true");
		assert.equal(held(mounted, "calendar"), false);
	});

	it("saves mail on without a new sign-in when Microsoft already allows it", async () => {
		const mounted = await mount(outlook({ syncedServices: ["Calendar"] }));

		mounted.click(switchFor(mounted, "mail"));
		await mounted.waitFor(() => patches().length === 1, "the save");

		assert.deepEqual(patches()[0]?.body, {
			syncedServices: ["Mail", "Calendar"],
		});
	});

	it("holds both switches still while a save is in flight", async () => {
		const mounted = await mount(outlook());

		mounted.click(switchFor(mounted, "calendar"));
		await mounted.waitFor(
			() => patches().length > 0 && held(mounted, "calendar"),
			"the save to start",
		);

		assert.equal(checked(mounted, "calendar"), "true");
		assert.equal(held(mounted, "mail"), true);
		assert.equal(held(mounted, "calendar"), true);
		mounted.click(switchFor(mounted, "mail"));
		assert.equal(patches().length, 1);
		assert.doesNotMatch(mounted.text(), /Stop syncing mail/);
	});

	it("states a refused calendar-on in the server's words, offers a report, and turns the switch back", async () => {
		const mounted = await mount(outlook(), () => httpError(400, REFUSAL));

		mounted.click(switchFor(mounted, "calendar"));
		await mounted.waitFor(
			() => mounted.text().includes(REFUSAL),
			"the refusal to show",
		);

		assert.match(mounted.text(), /Couldn't turn calendar on/);
		const report = mounted.byText("a", "Report an issue");
		assert.match(
			report.getAttribute("href") ?? "",
			/github\.com\/.+\/issues\/new/,
		);
		assert.equal(checked(mounted, "calendar"), "false");
		assert.equal(held(mounted, "calendar"), false);
	});

	it("switches mail off directly and restores it when the server refuses", async () => {
		const mounted = await mount(
			outlook({ syncedServices: ["Mail", "Calendar"] }),
			() => httpError(400, REFUSAL),
		);

		mounted.click(switchFor(mounted, "mail"));
		await mounted.waitFor(
			() => mounted.text().includes(REFUSAL),
			"the refusal to show",
		);

		assert.deepEqual(patches()[0]?.body, { syncedServices: ["Calendar"] });
		assert.match(mounted.text(), /Couldn't turn mail off/);
		assert.equal(checked(mounted, "mail"), "true");
	});

	it("clears the refusal on the next try", async () => {
		let answer: Patch = () => httpError(400, REFUSAL);
		const mounted = await mount(outlook(), (call) => answer(call));

		mounted.click(switchFor(mounted, "calendar"));
		await mounted.waitFor(
			() => mounted.text().includes(REFUSAL),
			"the refusal to show",
		);

		answer = hang;
		mounted.click(switchFor(mounted, "calendar"));
		await mounted.waitFor(() => patches().length === 2, "the second save");

		assert.doesNotMatch(mounted.text(), /Couldn't turn calendar on/);
	});

	it("sends an ungranted calendar through the Microsoft sign-in, from a button", async () => {
		const mounted = await mount(outlook({ grantedScopes: MAIL_SCOPES }));

		mounted.click(mounted.byText("button", "Add Microsoft Calendar"));
		await mounted.waitFor(
			() => window.location.hash === "#microsoft-consent",
			"the redirect to Microsoft",
		);

		const [start] = http?.to("/oauth/microsoft/start") ?? [];
		assert.deepEqual(start?.body, {
			email: "alice@example.com",
			services: ["Mail", "Calendar"],
		});
		assert.equal(patches().length, 0);
		assert.equal(held(mounted, "mail"), true);
	});

	it("reflects the granted scopes once the sign-in returns", async () => {
		const mounted = await mount(
			outlook({ syncedServices: ["Mail", "Calendar"] }),
		);
		assert.equal(checked(mounted, "calendar"), "true");
		assert.doesNotMatch(mounted.text(), /Add Microsoft Calendar/);
	});

	it("switches a service off and says nothing about it", async () => {
		const mounted = await mount(
			outlook({ syncedServices: ["Mail", "Calendar"] }),
			() => undefined,
		);
		mounted.click(switchFor(mounted, "mail"));
		await mounted.waitFor(() => checked(mounted, "mail") === "false");
		assert.doesNotMatch(mounted.text(), /Undo|Stopped syncing/);
	});

	it("routes switching off the last service to removing the account", async () => {
		let removals = 0;
		const mounted = await mount(outlook(), hang, () => {
			removals += 1;
		});

		mounted.click(switchFor(mounted, "mail"));

		assert.equal(removals, 1);
		assert.equal(patches().length, 0);
	});
});
