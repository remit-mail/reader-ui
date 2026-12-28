// biome-ignore lint/style/useFilenamingConvention: TanStack Router convention
import assert from "node:assert";
import { afterEach, describe, test } from "node:test";
import {
	type AnyRoute,
	type AnyRouter,
	createMemoryHistory,
	createRootRoute,
	createRouter,
	Outlet,
	RouterProvider,
} from "@tanstack/react-router";
import { createElement } from "react";
import type { SignInProvider } from "../../lib/sign-in";
import {
	ALICE,
	appPassword,
	calendarOnly,
	GOOGLE,
	GOOGLE_WITH_MAIL,
	googleSignIn,
	MICROSOFT,
	mailAndCalendar,
	outlookEnded,
} from "../../mocks/story-frame/sign-in-world";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import { type HttpMock, mockFetch } from "../../test-support/http";
import { Route } from "./accounts.tsx";

/** Same-origin and hash-only, so jsdom performs it rather than logging it. */
const CONSENT_URL = "http://localhost/#consent";

// The router reads `self` at construction; the shared jsdom globals stop at
// `window`.
(globalThis as { self?: typeof globalThis }).self ??= globalThis;

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

const settle = async (dom: DomHarness): Promise<void> => {
	for (let round = 0; round < 4; round += 1) {
		await dom.flush();
		await dom.wait(20);
	}
};

/** jsdom has no `PageTransitionEvent`; `persisted` is what the hook reads. */
const pageShow = (persisted: boolean): Event => {
	const event = new Event("pageshow");
	Object.defineProperty(event, "persisted", { value: persisted });
	return event;
};

let router: AnyRouter;

/** The real route, mounted the way the generated tree mounts it. */
const mountAccounts = async (
	entry: string | undefined,
	config: { accounts: unknown[]; signInProviders?: SignInProvider[] },
): Promise<DomHarness> => {
	http = mockFetch((call) => {
		if (call.path.startsWith("/accounts/oauth/")) {
			return { authorizationUrl: CONSENT_URL };
		}
		if (call.path.endsWith("/config")) {
			return { ...config, mailboxes: [] };
		}
		return {};
	});

	const rootRoute = createRootRoute({ component: Outlet });
	const accountsRoute = (
		Route as unknown as { update: (options: unknown) => AnyRoute }
	).update({
		id: "/settings/accounts",
		path: "/settings/accounts",
		getParentRoute: () => rootRoute,
	});
	const routeTree = rootRoute.addChildren([
		accountsRoute,
	]) as unknown as AnyRoute;
	router = createRouter({
		routeTree,
		history: createMemoryHistory({
			initialEntries: [entry ?? "/settings/accounts"],
		}),
	}) as unknown as AnyRouter;
	await router.load();

	const mounted = createDomHarness();
	harness = mounted;
	mounted.renderApp(createElement(RouterProvider, { router }));
	await settle(mounted);
	return mounted;
};

describe("a provider's sign-in on the accounts page (reader#1817)", () => {
	afterEach(() => {
		harness?.close();
		harness = undefined;
		http?.restore();
		http = undefined;
	});

	const withGoogle = (account: { accountId: string }) => ({
		accounts: [account],
		signInProviders: [GOOGLE],
	});

	const pressSignIn = async (dom: DomHarness, name = "Google") => {
		// The step list names its step the same, so this is the last one.
		const button = dom
			.queryAll("button")
			.filter((node) => node.textContent === `Sign in with ${name}`)
			.at(-1);
		assert.ok(button);
		dom.click(button);
		await settle(dom);
	};

	const RETURNS = [
		{ shared: "its calendar", account: calendarOnly(), opens: "/calendar" },
		{
			shared: "its calendar beside a password",
			account: appPassword(googleSignIn()),
			opens: "/calendar",
		},
		{
			shared: "mail alone",
			account: mailAndCalendar({ syncedServices: ["Mail"] }),
			opens: "/mail/inbox",
		},
	];
	for (const { shared, account, opens } of RETURNS) {
		test(`an account that shared ${shared} opens ${opens}`, async () => {
			const dom = await mountAccounts(
				`/settings/accounts?provider=google&connected=${account.accountId}`,
				withGoogle(account),
			);
			await dom.waitFor(
				() => router.state.location.pathname === opens,
				`${opens} to open`,
			);
		});
	}

	test("an account that shared only its calendar can share its mail after all", async () => {
		const account = appPassword(googleSignIn());
		const dom = await mountAccounts(
			`/settings/accounts?provider=google&connected=${account.accountId}&missingServices=Mail`,
			{ accounts: [account], signInProviders: [GOOGLE_WITH_MAIL] },
		);
		await dom.waitFor(
			() => dom.text().includes("Google didn't share your mail."),
			"what is missing",
		);
		await pressSignIn(dom);
		assert.deepEqual(http?.to("/oauth/google/start")[0]?.body, {
			email: ALICE,
			services: ["Mail", "Calendar"],
			accountId: account.accountId,
		});
	});

	test("adding the mail after all starts from the date the account has (reader#2199)", async () => {
		const account = {
			...calendarOnly(),
			syncFrom: "2025-12-28T00:00:00+01:00",
		};
		const dom = await mountAccounts(
			`/settings/accounts?provider=google&connected=${account.accountId}&missingServices=Mail`,
			{ accounts: [account], signInProviders: [GOOGLE_WITH_MAIL] },
		);
		const date = () => dom.query<HTMLInputElement>('input[type="date"]');
		await dom.waitFor(() => date() !== null, "the choice");
		assert.equal(date()?.value, "2025-12-28");
		const [all, limited] = dom.queryAll('[role="radio"]');
		assert.equal(limited?.getAttribute("aria-checked"), "true");

		assert.ok(all);
		dom.click(all);
		await pressSignIn(dom);
		assert.equal(http?.to("/oauth/google/start")[0]?.body?.syncFrom, "");
	});

	test("adding the mail after all asks nothing when the server doesn't say from when", async () => {
		const account = { ...calendarOnly(), syncFrom: undefined };
		const dom = await mountAccounts(
			`/settings/accounts?provider=google&connected=${account.accountId}&missingServices=Mail`,
			{ accounts: [account], signInProviders: [GOOGLE_WITH_MAIL] },
		);
		await pressSignIn(dom);
		assert.equal(dom.query('[role="radio"]'), null);
		const [start] = http?.to("/oauth/google/start") ?? [];
		assert.ok(start?.body);
		assert.equal("syncFrom" in start.body, false);
	});

	test("another mailbox comes back to the account that was meant", async () => {
		const account = calendarOnly({ state: "Ended" });
		const dom = await mountAccounts(
			`/settings/accounts?provider=google&oauthError=other_account&oauthEmail=bob%40example.org&accountId=${account.accountId}`,
			withGoogle(account),
		);
		await dom.waitFor(
			() =>
				dom.text().includes(`You chose bob@example.org. Remit needs ${ALICE}.`),
			"what went wrong",
		);
		await pressSignIn(dom);
		assert.deepEqual(http?.to("/oauth/google/start")[0]?.body, {
			email: ALICE,
			services: ["Calendar"],
			accountId: account.accountId,
		});
	});

	for (const syncedServices of [["Mail", "Calendar"], ["Calendar"]] as const) {
		test(`coming back empty-handed with ${syncedServices.join(" and ")} on opens nothing while the sign-in is over`, async () => {
			const account = mailAndCalendar(
				{ syncedServices: [...syncedServices] },
				{ state: "Ended" },
			);
			const dom = await mountAccounts(undefined, withGoogle(account));
			dom.click(dom.byText("button", "Sign in again"));
			await settle(dom);
			await pressSignIn(dom);
			assert.equal(http?.to("/oauth/google/start").length, 1);
			dom.dispatch(dom.window, pageShow(true));
			await settle(dom);
			assert.equal(router.state.location.pathname, "/settings/accounts");
			assert.match(dom.text(), /At Google:/);
		});
	}

	test("an Outlook account signs in again, and says what its mail server said", async () => {
		const account = outlookEnded({ lastError: "Sending is turned off" });
		const dom = await mountAccounts(undefined, {
			accounts: [account],
			signInProviders: [MICROSOFT],
		});
		assert.match(dom.text(), /Sending is turned off/);
		dom.click(dom.byText("button", "Sign in again"));
		await settle(dom);
		await pressSignIn(dom, "Microsoft");
		assert.deepEqual(http?.to("/oauth/microsoft/start")[0]?.body, {
			email: account.email,
			services: ["Mail"],
			accountId: account.accountId,
		});
	});

	test("nobody is sent to a provider that this Remit doesn't offer", async () => {
		const dom = await mountAccounts(undefined, withGoogle(outlookEnded()));
		assert.match(
			dom.text(),
			/Nobody can sign in with Microsoft on this Remit yet\./,
		);
		assert.doesNotMatch(dom.text(), /Sign in again/);
	});

	test("a Gmail account with an app password adds its calendar, and keeps its mail", async () => {
		const account = appPassword();
		const dom = await mountAccounts(undefined, withGoogle(account));
		const calendar = dom.queryAll('[role="switch"]')[1];
		assert.ok(calendar, "expected a switch for the calendar");
		dom.click(calendar);
		await settle(dom);
		await pressSignIn(dom);
		assert.deepEqual(http?.to("/oauth/google/start")[0]?.body, {
			email: ALICE,
			services: ["Calendar"],
			accountId: account.accountId,
		});
	});

	test("a Gmail account has nothing to add where the server lists no provider", async () => {
		const dom = await mountAccounts(undefined, { accounts: [appPassword()] });
		assert.match(dom.text(), /Gmail/);
		assert.doesNotMatch(dom.text(), /Google/);
	});

	test("the sign-in goes on its own, after a question, once nothing uses it", async () => {
		const account = {
			...appPassword(googleSignIn()),
			syncedServices: ["Mail" as const],
		};
		const dom = await mountAccounts(undefined, withGoogle(account));
		dom.click(dom.byText("button", "Remove the sign-in with Google"));
		assert.match(dom.text(), /Your Google calendars go from Remit/);
		assert.deepEqual(http?.to(`/accounts/${account.accountId}/sign-in`), []);
		dom.click(dom.byText("button", "Remove the sign-in"));
		await settle(dom);
		assert.equal(
			http?.to(`/accounts/${account.accountId}/sign-in`)[0]?.method,
			"DELETE",
		);
	});
});
