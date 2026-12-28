/**
 * Walking the onboarding wizard end to end. The flow is the product here: a
 * first-run user gets from "welcome" to a syncing account without ever seeing
 * a server setting they have to know, and when the connection test fails the
 * wizard sends them back to the step that can fix it — credentials for a
 * rejected password, servers for an unreachable host.
 */

import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { act, createElement } from "react";
import {
	REDIRECT_STALL_MS,
	redirectStallMessage,
} from "../../hooks/useRedirectEnded";
import type { SignInProvider, SignInTask } from "../../lib/sign-in";
import {
	ACCOUNT,
	appPassword,
	GOOGLE,
	MICROSOFT,
	mailAndCalendar,
	NORTHWIND,
	outlookEnded,
} from "../../mocks/story-frame/sign-in-world";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { makeSidebar } from "../../test-support/fixtures";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { matthijs, matthijsFolders } from "../../test-support/special-folders";
import { OnboardingWizard } from "./OnboardingWizard";

let harness: DomHarness | undefined;
let http: HttpMock;

interface TestConnectionResult {
	imapSuccess: boolean;
	smtpSuccess: boolean;
	imapError?: string;
	smtpError?: string;
}

const OK: TestConnectionResult = { imapSuccess: true, smtpSuccess: true };

/**
 * Same-origin and hash-only: jsdom implements that navigation, so the redirect
 * the wizard starts runs for real instead of logging an unimplemented one.
 */
const CONSENT_URL = "http://localhost/#consent";

/** The last request of a lookup; the provider table and Mozilla come first. */
const DOMAIN_LOOKUP = "config-v1.1.xml";

interface Backend {
	test?: TestConnectionResult;
	syncPhase?: string;
	lastError?: string;
	mailboxCountTotal?: number;
	mailboxCountSynced?: number;
	accounts?: object[];
	accountsAfterSignIn?: object[];
	/** What the server's provider list holds. */
	signInProviders?: SignInProvider[];
	/** What the server's answer to an account creation waits for. */
	creating?: Promise<void>;
	/** What the lookup of an unknown domain waits for. */
	lookup?: Promise<void>;
}

const completed: string[] = [];
const signedIn: string[] = [];
const cancelled: string[] = [];

const start = (
	backend: Backend = {},
	skipWelcome = false,
	signInTask?: SignInTask,
): DomHarness => {
	http = mockFetch(async (call) => {
		if (call.path === "/accounts/test-connection") return backend.test ?? OK;
		if (call.path.startsWith("/accounts/oauth/")) {
			return { authorizationUrl: CONSENT_URL };
		}
		if (call.path === "/accounts") {
			await backend.creating;
			return { accountId: "acc-new" };
		}
		if (call.path.endsWith(DOMAIN_LOOKUP)) {
			await backend.lookup;
			return new Response(null, { status: 404 });
		}
		if (
			call.path === "/config" &&
			(backend.accounts || backend.accountsAfterSignIn)
		) {
			const before = backend.accounts ?? [];
			const isBack = http.calls.some(({ path }) => path.endsWith("/start"));
			return {
				accounts: isBack ? (backend.accountsAfterSignIn ?? before) : before,
				signInProviders: backend.signInProviders,
				mailboxes: [],
			};
		}
		if (call.path === "/config") {
			return {
				accounts: [
					{ ...matthijs, accountId: "acc-new", lastError: backend.lastError },
				],
				mailboxes: [],
			};
		}
		if (call.path.endsWith("/sidebar")) return makeSidebar(matthijsFolders);
		if (call.path.endsWith("/sync/status")) {
			return {
				accountId: "acc-new",
				syncPhase: backend.syncPhase ?? "complete",
				mailboxCountTotal: backend.mailboxCountTotal ?? 4,
				mailboxCountSynced: backend.mailboxCountSynced ?? 4,
				mailboxes: [
					{
						mailboxId: "mbx-inbox",
						fullPath: "INBOX",
						messagesTotal: 120,
						messagesSynced: 120,
					},
				],
			};
		}
		return {};
	});
	harness = createDomHarness();
	harness.renderApp(
		createElement(OnboardingWizard, {
			skipWelcome,
			onComplete: (accountId: string) => completed.push(accountId),
			onCancel: () => cancelled.push("cancelled"),
			onSignedIn: (accountId: string) => signedIn.push(accountId),
			signInTask,
		}),
	);
	return harness;
};

beforeEach(() => {
	completed.length = 0;
	signedIn.length = 0;
	cancelled.length = 0;
});

afterEach(() => {
	harness?.close();
	harness = undefined;
	http.restore();
});

/** The wizard's server fields carry generated ids; the placeholder is stable. */
const imapHostField = (dom: DomHarness): HTMLInputElement => {
	const input = dom.query<HTMLInputElement>(
		'input[placeholder="imap.example.com"]',
	);
	assert.ok(input, "expected the IMAP host field");
	return input;
};

const clickText = (dom: DomHarness, text: string): void => {
	dom.click(dom.byText("button", text));
};

// What goes to the server holds the offset of the time zone here.
process.env.TZ = "Europe/Amsterdam";
const DAY = "2025-12-28";
const SYNC_FROM = "2025-12-28T00:00:00+01:00";

const startFrom = (dom: DomHarness, day: string): void => {
	const field = dom.query<HTMLInputElement>('input[type="date"]');
	assert.ok(field, "expected the start date");
	dom.type(field, day);
};

/** Welcome → Connector → Address, with an address the provider table knows. */
const walkToServers = async (
	dom: DomHarness,
	email = "alice@fastmail.com",
): Promise<void> => {
	const welcome = dom
		.queryAll("button")
		.find((button) => button.textContent?.includes("Add your first account"));
	if (welcome) dom.click(welcome);
	const emailField = dom.query<HTMLInputElement>("#onboarding-email");
	assert.ok(emailField);
	dom.type(emailField, email);
	clickText(dom, "Continue");
	await dom.flush();
};

const walkToTest = async (dom: DomHarness): Promise<void> => {
	await walkToServers(dom);
	const password = dom.query<HTMLInputElement>("#credentials-password");
	assert.ok(password);
	dom.type(password, "app-password");
	clickText(dom, "Test connection");
	await dom.flush();
	// The test step stages IMAP then SMTP on a short delay before it settles.
	await dom.wait(500);
};

/** A verified connection carries on to the sync step on its own, after a beat. */
const walkToSync = async (dom: DomHarness): Promise<void> => {
	await walkToTest(dom);
	await dom.wait(900);
	// Creation resolves, then the sync-status poll behind it.
	for (let round = 0; round < 4; round += 1) {
		await dom.flush();
		await dom.wait(20);
	}
};

describe("OnboardingWizard — the first-run path", () => {
	it("opens on the welcome step with no server settings in sight", () => {
		const dom = start();
		assert.match(dom.text(), /Welcome to Remit/);
		assert.equal(dom.query("#onboarding-email"), null);
	});

	it("asks for the address at once where the server lists no provider", () => {
		const dom = start({}, true);
		assert.ok(dom.query("#onboarding-email"));
		assert.doesNotMatch(dom.text(), /Which account do you want to add/);
	});

	it("fills the server settings from the address alone", async () => {
		const dom = start();
		await walkToServers(dom);

		assert.match(dom.text(), /Sign in to fastmail.com/);
		assert.doesNotMatch(dom.text(), /Confirm server settings/);
	});

	it("uses the detected Gmail settings without a server review", async () => {
		const dom = start();
		await walkToServers(dom, "alice@gmail.com");

		assert.match(dom.text(), /Sign in to gmail.com/);
		assert.doesNotMatch(dom.text(), /Confirm server settings/);
		assert.match(dom.text(), /create an app password/);
		const link = dom.byText("a", "How to create an app password");
		assert.equal(
			link.getAttribute("href"),
			"https://support.google.com/accounts/answer/185833",
		);
	});

	it("falls back to a guess for a domain nobody has heard of", async () => {
		const dom = start();
		await walkToServers(dom, "alice@unheard-of.example");

		assert.equal(imapHostField(dom).value, "imap.unheard-of.example");
	});

	it("refuses an address that is not one, without leaving the step", async () => {
		const dom = start();
		clickText(dom, "Add your first account");
		const emailField = dom.query<HTMLInputElement>("#onboarding-email");
		assert.ok(emailField);
		dom.type(emailField, "not-an-address");
		clickText(dom, "Continue");
		await dom.flush();

		assert.match(dom.text(), /Enter a valid email address/);
		assert.ok(dom.query("#onboarding-email"));
	});

	it("tests the connection with what the user entered", async () => {
		const dom = start();
		await walkToTest(dom);

		const [tested] = http.to("/accounts/test-connection");
		assert.ok(tested);
		assert.equal(tested.body?.imapHost, "imap.fastmail.com");
		assert.equal(tested.body?.password, "app-password");
		assert.equal(tested.body?.username, "alice@fastmail.com");
		assert.match(dom.text(), /Connection verified/);
	});

	it("creates the account from what the wizard collected", async () => {
		const dom = start();
		await walkToSync(dom);

		const [created] = http.calls.filter(
			(call) => call.path === "/accounts" && call.method === "POST",
		);
		assert.ok(created, "a verified connection carries on to creation");
		assert.equal(created.body?.email, "alice@fastmail.com");
		assert.equal(created.body?.imapHost, "imap.fastmail.com");
		assert.equal(created.body?.password, "app-password");
		assert.equal("syncFrom" in (created.body ?? {}), false);
		assert.match(dom.text(), /120 \/ 120 messages/);
	});

	it("creates the account with the date, and shows no total then (reader#2199)", async () => {
		const dom = start({ syncPhase: "syncing_inbox" });
		clickText(dom, "Add your first account");
		startFrom(dom, DAY);
		await walkToSync(dom);

		const [created] = http.calls.filter(
			(call) => call.path === "/accounts" && call.method === "POST",
		);
		assert.equal(created?.body?.syncFrom, SYNC_FROM);
		assert.match(dom.text(), /INBOX120 messages/);
	});

	for (const skipWelcome of [false, true]) {
		it(`opens the inbox immediately after ${skipWelcome ? "add-account" : "first-run"} setup`, async () => {
			const dom = start({}, skipWelcome);
			await walkToSync(dom);

			assert.match(dom.text(), /INBOX/);
			assert.match(dom.text(), /4 mailboxes found/);
			clickText(dom, "Go to inbox");
			await dom.waitFor(() => completed.length > 0);
			assert.deepEqual(completed, ["acc-new"]);
		});
	}
});

describe("OnboardingWizard — leaving a step", () => {
	const hasExit = (dom: DomHarness) =>
		dom
			.queryAll("button")
			.some((button) => button.textContent?.trim() === "Exit");

	it("drops the lookup of an address the person exited from", async () => {
		const lookup = Promise.withResolvers<void>();
		const dom = start({ lookup: lookup.promise });
		await walkToServers(dom, "alice@unheard-of.example");
		await dom.waitFor(() => http.to(DOMAIN_LOOKUP).length > 0);
		assert.match(dom.text(), /What's the email address/);

		clickText(dom, "Exit");
		lookup.resolve();
		// A 404 has no body to read, so only promise callbacks are left, and all
		// of them run before the next timer.
		await dom.wait(0);
		assert.match(dom.text(), /Welcome to Remit/);
	});

	it("offers no Exit while the account is being created, then exits to its inbox", async () => {
		const creating = Promise.withResolvers<void>();
		const dom = start({ creating: creating.promise });
		await walkToSync(dom);
		await dom.waitFor(() => /Creating account/.test(dom.text()));
		assert.equal(hasExit(dom), false);

		creating.resolve();
		await dom.waitFor(() => /Go to inbox/.test(dom.text()));
		clickText(dom, "Exit");
		assert.deepEqual(completed, ["acc-new"]);
	});
});

describe("OnboardingWizard — a connection that does not work", () => {
	it("sends a rejected password back to credentials, not to servers", async () => {
		const dom = start({
			test: {
				imapSuccess: false,
				smtpSuccess: false,
				imapError: "Authentication failed",
			},
		});
		await walkToTest(dom);

		assert.match(dom.text(), /Authentication failed/);
		assert.match(dom.text(), /app password/i);
		clickText(dom, "Back to credentials");
		assert.ok(dom.query("#credentials-password"));
	});

	it("sends an unreachable host back to servers", async () => {
		const dom = start({
			test: {
				imapSuccess: false,
				smtpSuccess: false,
				imapError: "ECONNREFUSED",
			},
		});
		await walkToTest(dom);

		assert.match(dom.text(), /ECONNREFUSED/);
		clickText(dom, "Back to servers");
		assert.equal(imapHostField(dom).value, "imap.fastmail.com");
	});

	it("offers a retry that runs the test again rather than a dead end", async () => {
		const dom = start({
			test: {
				imapSuccess: false,
				smtpSuccess: false,
				imapError: "ECONNREFUSED",
			},
		});
		await walkToTest(dom);

		const before = http.to("/accounts/test-connection").length;
		clickText(dom, "Retry");
		await dom.flush();
		assert.equal(http.to("/accounts/test-connection").length, before + 1);
	});

	it("never reaches account creation while the connection is broken", async () => {
		const dom = start({
			test: { imapSuccess: false, smtpSuccess: false, imapError: "no route" },
		});
		await walkToTest(dom);
		await dom.wait(50);

		assert.deepEqual(
			http.calls.filter(
				(call) => call.path === "/accounts" && call.method === "POST",
			),
			[],
		);
	});
});

/** Enough rounds for the config read, the start call and its redirect. */
const settle = async (dom: DomHarness): Promise<void> => {
	for (let round = 0; round < 4; round += 1) {
		await dom.flush();
		await dom.wait(20);
	}
};

/** `settle`, for a spec that has taken the clock over: tick instead of wait. */
const settleOnMockedClock = async (dom: DomHarness): Promise<void> => {
	for (let round = 0; round < 4; round += 1) {
		await dom.flush();
		await act(async () => {
			mock.timers.tick(20);
		});
	}
};

/**
 * jsdom reports "prerender" unless it is pretending to be visual, and the
 * shared environment deliberately does not — so a spec that means "the window
 * is being looked at" has to say so.
 */
const setVisibility = (state: "hidden" | "visible"): void => {
	Object.defineProperty(document, "visibilityState", {
		configurable: true,
		get: () => state,
	});
};

/** jsdom has no `PageTransitionEvent`; `persisted` is what the hook reads. */
const pageShow = (persisted: boolean): Event => {
	const event = new Event("pageshow");
	Object.defineProperty(event, "persisted", { value: persisted });
	return event;
};

describe("OnboardingWizard — a sync that stalls", () => {
	it("says the account is still there and offers a retry", async () => {
		const dom = start({
			syncPhase: "error",
			lastError: "IMAP LOGIN failed",
		});
		await walkToSync(dom);

		assert.match(dom.text(), /Sync stalled/);
		assert.match(dom.text(), /still active/);
		assert.match(dom.text(), /IMAP LOGIN failed/);
	});
});

const serviceBoxes = (dom: DomHarness): Record<string, HTMLElement> => {
	const [mail, calendar] = dom.queryAll('[role="checkbox"]');
	assert.ok(mail && calendar, "expected a Mail and a Calendar checkbox");
	return { mail, calendar };
};

/** The step's own button. The step list names the step the same. */
const signInButton = (dom: DomHarness, name: string): HTMLButtonElement => {
	const button = dom
		.queryAll<HTMLButtonElement>("button")
		.filter((node) => node.textContent === `Sign in with ${name}`)
		.at(-1);
	assert.ok(button, `expected a button to sign in with ${name}`);
	return button;
};

const pressSignIn = (dom: DomHarness, name: string): void =>
	dom.click(signInButton(dom, name));

const comeBack = (dom: DomHarness): void => {
	setVisibility("hidden");
	dom.dispatch(dom.document, new Event("visibilitychange"));
	dom.dispatch(dom.window, new Event("pagehide"));
	setVisibility("visible");
	dom.dispatch(dom.document, new Event("visibilitychange"));
};

describe("OnboardingWizard — the server's provider list (reader#1817)", () => {
	afterEach(() => {
		Reflect.deleteProperty(document, "visibilityState");
	});

	const openPicker = async (
		signInProviders: SignInProvider[],
	): Promise<DomHarness> => {
		const dom = start({ signInProviders, accountsAfterSignIn: [] }, true);
		await dom.waitFor(
			() => dom.text().includes("Which account do you want to add?"),
			"the provider list",
		);
		return dom;
	};

	it("offers the providers in the order of the list, then a password", async () => {
		const dom = await openPicker([NORTHWIND, GOOGLE, MICROSOFT]);
		assert.deepEqual(
			dom
				.queryAll("button[aria-pressed]")
				.map((tile) => tile.querySelector("span + span")?.textContent),
			["Northwind", "Google Calendar", "Microsoft", "Another mail provider"],
		);
	});

	it("says what comes at the provider, then starts there for its one service", async () => {
		const dom = await openPicker([GOOGLE]);
		clickText(dom, "Continue");
		assert.match(
			dom.text(),
			/At Google:.*Tick every box, or Remit can't show everything you picked/,
		);
		assert.equal(dom.query('[role="checkbox"]'), null);

		pressSignIn(dom, "Google");
		await settle(dom);
		const [call] = http.to("/oauth/google/start");
		assert.deepEqual(call?.body, { services: ["Calendar"] });
	});

	it("asks which services to use, and goes nowhere without an answer", async () => {
		const dom = await openPicker([NORTHWIND]);
		clickText(dom, "Continue");
		const { calendar } = serviceBoxes(dom);
		pressSignIn(dom, "Northwind");
		assert.match(dom.text(), /Tick Mail, Calendar or both/);
		assert.deepEqual(http.to("/oauth/northwind/start"), []);

		dom.click(calendar);
		pressSignIn(dom, "Northwind");
		await settle(dom);
		assert.deepEqual(http.to("/oauth/northwind/start")[0]?.body, {
			services: ["Calendar"],
		});
	});

	it("signs in with the date, and not with a day in the future (reader#2199)", async () => {
		const dom = await openPicker([NORTHWIND]);
		clickText(dom, "Continue");
		dom.click(serviceBoxes(dom).mail);
		startFrom(dom, "9999-12-31");
		pressSignIn(dom, "Northwind");
		assert.match(dom.text(), /Choose a date from 1970 up to today/);
		assert.deepEqual(http.to("/oauth/northwind/start"), []);

		startFrom(dom, DAY);
		pressSignIn(dom, "Northwind");
		await settle(dom);
		assert.deepEqual(http.to("/oauth/northwind/start")[0]?.body, {
			services: ["Mail"],
			syncFrom: SYNC_FROM,
		});
	});

	const outlook = outlookEnded();
	for (const [who, provider, accounts, after] of [
		["a new account", GOOGLE, [], mailAndCalendar()],
		["an app password", GOOGLE, [appPassword()], mailAndCalendar()],
		[
			"a new Outlook account",
			MICROSOFT,
			[],
			{
				...outlook,
				signIn: { ...outlook.signIn, grantedServices: ["Mail"] },
			},
		],
	] as const)
		it(`opens ${who} when the sign-in ended in another window`, async () => {
			const dom = start(
				{
					signInProviders: [provider],
					accounts: [...accounts],
					accountsAfterSignIn: [after],
				},
				true,
			);
			await dom.waitFor(() => dom.text().includes("Which account"));
			clickText(dom, "Continue");
			pressSignIn(dom, provider.name);
			const path = `/oauth/${provider.key}/start`;
			await dom.waitFor(() => http.to(path).length > 0);
			assert.deepEqual(http.to(path)[0]?.body, { services: provider.services });
			await settle(dom);
			// The list that was read before the window left had no such account.
			comeBack(dom);
			await dom.waitFor(() => signedIn.length > 0, "the connected account");
			assert.deepEqual(signedIn, [ACCOUNT]);
		});

	it("puts a failed sign-in back on the same step, with what went wrong", async () => {
		const dom = start({ signInProviders: [GOOGLE], accounts: [] }, true, {
			provider: GOOGLE,
			services: ["Calendar"],
			wrong: "You stopped at Google. Nothing changed in Remit.",
		});
		assert.match(dom.text(), /You stopped at Google/);
		await settle(dom);
		clickText(dom, "Back");
		await settle(dom);
		clickText(dom, "Continue");
		assert.match(dom.text(), /At Google:/);
		assert.doesNotMatch(dom.text(), /You stopped at Google/);
	});
});

describe("OnboardingWizard — a redirect that stalls or comes back (#646)", () => {
	afterEach(() => {
		mock.timers.reset();
		Reflect.deleteProperty(document, "visibilityState");
	});

	const toSignIn = async (): Promise<DomHarness> => {
		const dom = start({ signInProviders: [MICROSOFT], accounts: [] }, true);
		await dom.waitFor(() => dom.text().includes("Which account"));
		clickText(dom, "Continue");
		await settle(dom);
		return dom;
	};

	const redirect = async (): Promise<DomHarness> => {
		const dom = await toSignIn();
		pressSignIn(dom, "Microsoft");
		await settle(dom);
		assert.equal(signInButton(dom, "Microsoft").disabled, true);
		return dom;
	};

	it("states the failure when the redirect never leaves the page (#964)", async () => {
		const dom = await toSignIn();

		// The stall watch is armed inside the click, so the clock has to be the
		// mocked one before the button is pressed.
		setVisibility("visible");
		mock.timers.enable({ apis: ["setTimeout"] });
		pressSignIn(dom, "Microsoft");
		await settleOnMockedClock(dom);
		assert.equal(signInButton(dom, "Microsoft").disabled, true);

		// No `pagehide` and no restore: the window stays where it is, being
		// looked at, past the point where a redirect that is going to happen has
		// happened.
		await act(async () => {
			mock.timers.tick(REDIRECT_STALL_MS);
		});
		await dom.flush();

		assert.equal(signInButton(dom, "Microsoft").disabled, false);
		assert.ok(
			dom.text().includes(redirectStallMessage("Microsoft")),
			"the button went live again without saying what failed",
		);
	});

	it("stays busy while the redirect is only being looked at", async () => {
		const dom = await redirect();

		// An app-switch away and back during the `assign` fetch: the window is
		// looked at again without ever having left.
		setVisibility("visible");
		dom.dispatch(dom.document, new Event("visibilitychange"));
		dom.dispatch(dom.window, pageShow(false));
		await settle(dom);

		assert.equal(signInButton(dom, "Microsoft").disabled, true);
	});

	for (const [how, back] of [
		["once the window has been away and come back", comeBack],
		[
			"on a page restored from the back-forward cache",
			(dom: DomHarness) => dom.dispatch(dom.window, pageShow(true)),
		],
	] as const)
		it(`re-arms the button ${how}`, async () => {
			const dom = await redirect();
			back(dom);
			await settle(dom);
			assert.equal(signInButton(dom, "Microsoft").disabled, false);
		});
});
