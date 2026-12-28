/**
 * The service switches on account settings (#1179). What is pinned here is the
 * contract the ADR binds: an IMAP account gets no switches at all, a service the
 * provider doesn't share yet says that it takes a sign-in, and a press asks the
 * host rather than flipping anything itself.
 */
import "@remit/test-dom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import type { AccountService } from "./account-service-choice.js";
import {
	type AccountServiceIntent,
	AccountServiceToggles,
	type AccountServiceTogglesProps,
} from "./account-service-toggles.js";

const bothServices: AccountService[] = ["Mail", "Calendar"];

const props = (
	overrides: Partial<AccountServiceTogglesProps> = {},
): AccountServiceTogglesProps => ({
	providerName: "Microsoft",
	offered: bothServices,
	enabled: bothServices,
	consented: bothServices,
	onRequestChange: () => {},
	...overrides,
});

const render = (overrides: Partial<AccountServiceTogglesProps> = {}): string =>
	renderToString(createElement(AccountServiceToggles, props(overrides)));

interface Press {
	service: AccountService;
	intent: AccountServiceIntent;
}

function pressSwitch(
	index: number,
	overrides: Partial<AccountServiceTogglesProps> = {},
): Press[] {
	const container = document.createElement("div");
	document.body.appendChild(container);
	const root = createRoot(container);
	const presses: Press[] = [];

	act(() => {
		root.render(
			createElement(
				AccountServiceToggles,
				props({
					...overrides,
					onRequestChange: (service, intent) =>
						presses.push({ service, intent }),
				}),
			),
		);
	});

	const switches =
		container.querySelectorAll<HTMLButtonElement>('[role="switch"]');
	act(() => {
		switches[index]?.click();
	});

	act(() => {
		root.unmount();
	});
	container.remove();
	return presses;
}

describe("AccountServiceToggles", () => {
	it("shows each switch in the state the account is in", () => {
		const html = render({ enabled: ["Calendar"] });
		assert.equal(html.match(/aria-checked="true"/g)?.length, 1);
		assert.equal(html.match(/aria-checked="false"/g)?.length, 1);
	});

	it("renders nothing for an IMAP account, which has mail alone", () => {
		assert.equal(render({ offered: ["Mail"], enabled: ["Mail"] }), "");
	});

	it("says that a service the provider doesn't share takes a sign-in", () => {
		const html = render({ enabled: ["Mail"], consented: ["Mail"] });
		assert.match(html, /you sign in with Microsoft/);
		assert.equal(html.match(/role="switch"/g)?.length, 2);
	});

	it("says what a service that is off but shared leaves behind", () => {
		assert.match(render({ enabled: ["Mail"] }), /events are only hidden/);
		const mailOff = {
			enabled: ["Calendar"],
		} satisfies Partial<AccountServiceTogglesProps>;
		assert.match(render(mailOff), /may remove its own copy/);
		const kept = render({ ...mailOff, keepsMail: true });
		assert.match(kept, /couldn&#x27;t reach this mailbox/);
		assert.doesNotMatch(kept, /may remove/);
	});

	it("shows what a person can do with a calendar only while it is on", () => {
		const calendarActions = "Choose calendars";
		assert.match(render({ calendarActions }), /Choose calendars/);
		assert.doesNotMatch(
			render({ calendarActions, enabled: ["Mail"] }),
			/Choose calendars/,
		);
	});

	it("asks the host to switch a running service off", () => {
		assert.deepEqual(pressSwitch(0), [{ service: "Mail", intent: "off" }]);
	});

	it("asks the host to switch a stopped service on", () => {
		assert.deepEqual(pressSwitch(1, { enabled: ["Mail"] }), [
			{ service: "Calendar", intent: "on" },
		]);
	});

	it("holds every switch still while the host has a change in flight", () => {
		assert.deepEqual(pressSwitch(1, { enabled: ["Mail"], disabled: true }), []);
		assert.equal(
			render({ disabled: true }).match(/aria-disabled="true"/g)?.length,
			2,
		);
	});
});
