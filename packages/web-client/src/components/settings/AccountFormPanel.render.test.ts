/**
 * The add/edit account form. The cases here are the ones where the form does
 * something the user did not type: it refuses a new account without a
 * password, it derives SMTP from IMAP rather than saving an account that
 * cannot send (#196), it keeps a stored password when the field was never
 * touched, and it fills the server fields from a provider preset.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { onlineManager } from "@tanstack/react-query";
import { createElement } from "react";
import "../../lib/client";
import { canUpdate } from "../../lib/pwa-update";
import { outlookEnded } from "../../mocks/story-frame/sign-in-world";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { makeAccount } from "../../test-support/fixtures";
import {
	type HttpCall,
	type HttpMock,
	mockFetch,
} from "../../test-support/http";
import { AccountFormPanel } from "./AccountFormPanel";

const account = makeAccount({
	accountId: "acc-1",
	email: "alice@example.com",
	imapHost: "imap.example.com",
});

let harness: DomHarness | undefined;
let http: HttpMock;

beforeEach(() => {
	http = mockFetch((call) =>
		call.path === "/config"
			? { accounts: [account], mailboxes: [] }
			: { accountId: "acc-new" },
	);
});

afterEach(() => {
	harness?.close();
	harness = undefined;
	http.restore();
});

const mount = (
	props: Partial<Parameters<typeof AccountFormPanel>[0]> = {},
): DomHarness => {
	harness = createDomHarness();
	harness.renderApp(
		createElement(AccountFormPanel, {
			isOpen: true,
			onClose: () => undefined,
			...props,
		}),
	);
	return harness;
};

const field = (dom: DomHarness, id: string): HTMLInputElement => {
	const input = dom.query<HTMLInputElement>(`#${id}`);
	if (!input) throw new Error(`no field #${id}`);
	return input;
};

const submit = async (dom: DomHarness): Promise<void> => {
	const form = dom.query<HTMLFormElement>("#account-form");
	if (!form) throw new Error("no account form");
	dom.dispatch(form, new dom.window.Event("submit", { bubbles: true }));
	await dom.flush();
	await dom.flush();
};

const saved = (): HttpCall | undefined =>
	http.calls.find((call) => call.method === "POST" || call.method === "PATCH");

it("holds back an app update while it is open", async () => {
	const dom = mount({ account });
	await dom.flush();
	assert.equal(canUpdate(), false);
	// Settings keeps the panel mounted when it closes.
	dom.renderApp(
		createElement(AccountFormPanel, {
			isOpen: false,
			onClose: () => undefined,
			account,
		}),
	);
	await dom.flush();
	assert.equal(canUpdate(), true);
});

const body = (call: HttpCall | undefined): Record<string, unknown> => {
	assert.ok(call, "expected the form to reach the API");
	assert.ok(call.body, "expected a request body");
	return call.body;
};

describe("AccountFormPanel — adding an account", () => {
	it("refuses to save without a password and says so, rather than posting", async () => {
		const dom = mount();
		dom.type(field(dom, "account-email"), "alice@example.com");
		dom.type(field(dom, "imap-host"), "imap.example.com");

		await submit(dom);

		assert.match(dom.text(), /Password is required/);
		assert.equal(saved(), undefined);
	});

	it("reports a missing IMAP host in the same pass as the rest", async () => {
		const dom = mount();
		dom.type(field(dom, "account-email"), "alice@example.com");
		dom.type(field(dom, "account-password"), "hunter2");

		await submit(dom);

		assert.match(dom.text(), /IMAP host is required/);
		assert.equal(saved(), undefined);
	});

	it("derives SMTP from the IMAP host so the account can send (#196)", async () => {
		const dom = mount();
		dom.type(field(dom, "account-email"), "alice@example.com");
		dom.type(field(dom, "account-password"), "hunter2");
		dom.type(field(dom, "imap-host"), "imap.example.com");

		await submit(dom);

		const sent = body(saved());
		assert.equal(sent.smtpHost, "smtp.example.com");
		assert.equal(sent.smtpPort, 587);
		assert.equal(sent.smtpStartTls, true);
		assert.equal(sent.smtpTls, false);
	});

	it("never overrides an SMTP host the user typed", async () => {
		const dom = mount();
		dom.type(field(dom, "account-email"), "alice@example.com");
		dom.type(field(dom, "account-password"), "hunter2");
		dom.type(field(dom, "imap-host"), "imap.example.com");
		dom.type(field(dom, "smtp-host"), "relay.example.net");

		await submit(dom);

		assert.equal(body(saved()).smtpHost, "relay.example.net");
	});

	it("sends no SMTP credentials unless the user asked for separate ones", async () => {
		const dom = mount();
		dom.type(field(dom, "account-email"), "alice@example.com");
		dom.type(field(dom, "account-password"), "hunter2");
		dom.type(field(dom, "imap-host"), "imap.example.com");

		await submit(dom);

		const sent = body(saved());
		assert.equal(sent.smtpUsername, undefined);
		assert.equal(sent.smtpPassword, undefined);
	});

	it("closes itself once the account is created", async () => {
		let closed = 0;
		const dom = mount({
			onClose: () => {
				closed += 1;
			},
		});
		dom.type(field(dom, "account-email"), "alice@example.com");
		dom.type(field(dom, "account-password"), "hunter2");
		dom.type(field(dom, "imap-host"), "imap.example.com");

		await submit(dom);

		assert.equal(closed, 1);
	});
});

describe("AccountFormPanel — provider presets", () => {
	const pickFastmail = (dom: DomHarness): void => {
		const select = dom.query("#account-provider");
		assert.ok(select);
		dom.select(select, "Fastmail");
	};

	it("fills and locks the server fields the preset owns", () => {
		const dom = mount();
		pickFastmail(dom);

		assert.equal(field(dom, "imap-host").value, "imap.fastmail.com");
		assert.equal(field(dom, "imap-port").value, "993");
		assert.equal(field(dom, "imap-host").readOnly, true);
		assert.match(dom.text(), /locked/);
	});

	it("hands the server fields back on Advanced", () => {
		const dom = mount();
		pickFastmail(dom);

		dom.click(dom.byText("button", "Advanced"));

		assert.equal(field(dom, "imap-host").readOnly, false);
		assert.match(dom.text(), /Use preset settings/);
	});

	it("adopts the email as the username when the user left it blank", () => {
		const dom = mount();
		dom.type(field(dom, "account-email"), "alice@fastmail.com");
		pickFastmail(dom);

		assert.equal(field(dom, "account-username").value, "alice@fastmail.com");
	});

	it("points at the provider's app-password help", () => {
		const dom = mount();
		pickFastmail(dom);
		const link = dom.byText("a", "Get an app password");
		assert.match(link.getAttribute("href") ?? "", /fastmail/);
	});
});

describe("AccountFormPanel — editing an account", () => {
	it("starts the password blank and keeps the stored one on save", async () => {
		const dom = mount({ account });
		assert.equal(field(dom, "account-password").value, "");
		assert.equal(
			field(dom, "account-password").placeholder,
			"Leave empty to keep current",
		);

		await submit(dom);

		const call = saved();
		assert.equal(call?.method, "PATCH");
		assert.equal(call?.path, "/accounts/acc-1");
		assert.equal(body(call).password, undefined);
	});

	it("sends the new password once the field is touched", async () => {
		const dom = mount({ account });
		dom.type(field(dom, "account-password"), "new-app-password");

		await submit(dom);

		assert.equal(body(saved()).password, "new-app-password");
	});

	it("sends no server when only the display name changed", async () => {
		const dom = mount({ account: { ...account, smtpHost: "", smtpPort: 0 } });
		dom.type(field(dom, "account-displayName"), "Personal");

		await submit(dom);

		const sent = body(saved());
		assert.equal(sent.displayName, "Personal");
		assert.deepEqual(
			Object.keys(sent).filter((key) => /^(imap|smtp)/.test(key)),
			[],
		);
	});

	const sendingOff = {
		...account,
		smtpEnabled: false,
		smtpHost: "smtp.example.com",
	};

	it("leaves sending off when only a password is saved", async () => {
		const dom = mount({ account: sendingOff });
		dom.type(field(dom, "account-password"), "new-app-password");

		await submit(dom);

		const sent = body(saved());
		assert.equal(sent.password, "new-app-password");
		assert.equal(sent.smtpEnabled, undefined);
		assert.equal(sent.smtpHost, undefined);
	});

	it("turns sending on for somebody who came to set it up", async () => {
		const dom = mount({ account: sendingOff, focusSmtp: true });

		await submit(dom);

		assert.equal(body(saved()).smtpEnabled, true);
	});

	const refuse = (code: string, message: string): void => {
		http.restore();
		http = mockFetch((call) =>
			call.method === "PATCH"
				? new Response(JSON.stringify({ status: 400, code, message }), {
						status: 400,
					})
				: { accounts: [account], mailboxes: [] },
		);
	};

	it("shows the server's sentence, whatever its code, and stays open", async () => {
		refuse("some_code", "This server can't be used.");
		let closed = false;
		const dom = mount({
			account,
			onClose: () => {
				closed = true;
			},
		});
		dom.type(field(dom, "imap-host"), "mail.example.net");

		await submit(dom);

		assert.match(dom.text(), /Nothing was saved\.This server can't be used\./);
		assert.equal(field(dom, "imap-host").value, "mail.example.net");
		assert.equal(closed, false);
	});

	it("opens the password with the server's sentence when it asks for it", async () => {
		refuse(
			"account_password_required",
			"Enter the password. Nothing was saved.",
		);
		const dom = mount({ account });
		dom.type(field(dom, "imap-host"), "mail.example.net");

		await submit(dom);

		const password = field(dom, "account-password");
		assert.equal(dom.document.activeElement, password);
		assert.equal(password.getAttribute("aria-invalid"), "true");
		assert.equal(dom.text().split("Nothing was saved.").length, 2);
	});

	const ownSmtpLogin = { ...account, smtpUsername: "sender@example.com" };

	it("saves that sending no longer has its own login, without a password", async () => {
		const dom = mount({ account: ownSmtpLogin });
		assert.doesNotMatch(dom.text(), /Saving removes/);
		dom.click(field(dom, "smtp-different-credentials"));
		assert.match(dom.text(), /Saving removes the SMTP username and password/);

		await submit(dom);

		const sent = body(saved());
		assert.equal(sent.smtpUsername, "");
		assert.equal(sent.password, undefined);
		assert.equal(sent.smtpPassword, undefined);
	});

	it("sends no SMTP login when the box was off and stays off", async () => {
		const dom = mount({ account });
		assert.doesNotMatch(dom.text(), /Saving removes/);

		await submit(dom);

		assert.equal(body(saved()).smtpUsername, undefined);
	});

	it("asks for the account's password once sending no longer has its own login", async () => {
		refuse("account_password_required", "Enter the password of alice.");
		const dom = mount({ account: ownSmtpLogin });
		dom.click(field(dom, "smtp-different-credentials"));

		await submit(dom);

		const password = field(dom, "account-password");
		assert.equal(dom.document.activeElement, password);
		assert.match(dom.text(), /Enter the password of alice\./);
		assert.equal(dom.query("#smtp-password"), null);

		dom.type(password, "app-password");
		await submit(dom);

		const again = http.calls.filter(({ method }) => method === "PATCH")[1];
		assert.equal(body(again).smtpUsername, "");
		assert.equal(body(again).password, "app-password");
	});

	it("asks for the SMTP password while sending keeps its own login", async () => {
		refuse("account_password_required", "Enter the password for sending.");
		const dom = mount({ account: ownSmtpLogin });
		dom.type(field(dom, "smtp-host"), "smtp.example.net");

		await submit(dom);

		assert.equal(dom.document.activeElement, field(dom, "smtp-password"));
		assert.match(dom.text(), /Enter the password for sending\./);
	});

	it("says what to do when the connection is lost, also when the browser knows it is offline", async (t) => {
		onlineManager.setOnline(false);
		t.after(() => onlineManager.setOnline(true));
		http.restore();
		http = mockFetch((call) =>
			call.method === "PATCH"
				? Promise.reject(new TypeError("Failed to fetch"))
				: { accounts: [account], mailboxes: [] },
		);
		const dom = mount({ account });

		await submit(dom);

		assert.match(dom.text(), /can't tell if the account was saved/);
		assert.match(dom.text(), /Check your internet connection and try again/);
		assert.doesNotMatch(dom.text(), /Failed to fetch/);
	});

	it("switches an imported account on and syncs it once it has its password", async () => {
		const dom = mount({
			account: { ...account, connectionState: "credentials_missing" },
		});
		const password = field(dom, "account-password");
		assert.equal(password.placeholder, "");
		dom.type(password, "new-app-password");

		await submit(dom);

		assert.equal(body(saved()).isActive, true);
		assert.equal(http.to("/accounts/acc-1/sync").length, 1);
	});

	it("reveals the password the user types, not a mask", () => {
		const dom = mount({ account });
		dom.type(field(dom, "account-password"), "new-app-password");

		dom.click(dom.byLabel("Show password"));

		const input = field(dom, "account-password");
		assert.equal(input.getAttribute("type"), "text");
		assert.equal(input.value, "new-app-password");
	});

	it("reveals an empty field before anything is typed", () => {
		const dom = mount({ account });

		dom.click(dom.byLabel("Show password"));

		assert.equal(field(dom, "account-password").value, "");
	});

	it("tests the connection against the stored password while the field is blank", async () => {
		const dom = mount({ account });
		dom.click(dom.byText("button", "Test IMAP Connection"));
		await dom.flush();

		const [test] = http.to("/accounts/test-connection");
		const sent = body(test);
		assert.equal(sent.accountId, "acc-1");
		assert.equal(sent.password, undefined);
		assert.equal(sent.imapHost, "imap.example.com");
	});

	it("shows a read-only summary for an account that signs in — no credential fields", () => {
		const dom = mount({
			account: outlookEnded(),
		});
		assert.match(dom.text(), /Sign-in with Microsoft/);
		assert.equal(dom.query("#account-password"), null);
		assert.equal(dom.query("#imap-host"), null);
	});
});
