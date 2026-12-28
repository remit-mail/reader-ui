import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { useQuery } from "@tanstack/react-query";
import { createElement } from "react";
import type { SignInTask } from "../../lib/sign-in";
import {
	appPassword,
	GOOGLE_WITH_MAIL,
	googleSignIn,
	mailAndCalendar,
} from "../../mocks/story-frame/sign-in-world";
import { createDomHarness, type DomHarness } from "../../test-support/dom";
import {
	type HttpCall,
	type HttpMock,
	httpError,
	mockFetch,
} from "../../test-support/http";
import { AccountItem } from "./AccountItem";

const REFUSAL = "The mail server refused the change. Try again later.";

/** The sign-ins that a press asked for. */
const asked: SignInTask[] = [];

let harness: DomHarness | undefined;
let http: HttpMock | undefined;

afterEach(() => {
	harness?.close();
	harness = undefined;
	http?.restore();
	http = undefined;
	asked.length = 0;
});

type Patch = (call: HttpCall) => unknown;

const hang: Patch = () => new Promise(() => {});

const Screen = ({ onRemoveAccount }: { onRemoveAccount: () => void }) => {
	const { data } = useQuery(configOperationsGetConfigOptions());
	const account = data?.accounts[0];
	if (!account) return null;
	return createElement(AccountItem, {
		account,
		providers: [GOOGLE_WITH_MAIL],
		calendars: [],
		onSignIn: (task) => asked.push(task),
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

/** Presses the mail switch and answers the question. */
const turnMailOff = async (mounted: DomHarness): Promise<void> => {
	mounted.click(switchFor(mounted, "mail"));
	await mounted.waitFor(() => /Turn mail off\?/.test(mounted.text()));
	assert.equal(patches().length, 0);
	mounted.click(mounted.byText("button", "Turn mail off"));
};

const checked = (mounted: DomHarness, name: string): string | null =>
	switchFor(mounted, name).getAttribute("aria-checked");

const held = (mounted: DomHarness, name: string): boolean =>
	switchFor(mounted, name).getAttribute("aria-disabled") === "true";

const patches = (): HttpCall[] =>
	(http?.calls ?? []).filter((call) => call.method === "PATCH");

describe("AccountServices", () => {
	it("renders no switches for an account whose provider isn't offered", async () => {
		const mounted = await mount({
			...appPassword(),
			imapHost: "imap.example.com",
		});
		assert.equal(mounted.queryAll('[role="switch"]').length, 0);
	});

	it("shows each switch in the state the server holds", async () => {
		const mounted = await mount(mailAndCalendar({ syncedServices: ["Mail"] }));
		assert.equal(checked(mounted, "mail"), "true");
		assert.equal(checked(mounted, "calendar"), "false");
	});

	it("saves calendar on and settles on the value the server returns", async () => {
		const mounted = await mount(
			mailAndCalendar({ syncedServices: ["Mail"] }),
			() => undefined,
		);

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

	it("saves mail on without a new sign-in when the provider already allows it", async () => {
		const mounted = await mount(
			mailAndCalendar({ syncedServices: ["Calendar"] }),
		);

		mounted.click(switchFor(mounted, "mail"));
		await mounted.waitFor(() => patches().length === 1, "the save");

		assert.deepEqual(patches()[0]?.body, {
			syncedServices: ["Mail", "Calendar"],
		});
	});

	it("holds both switches still while a save is in flight", async () => {
		const mounted = await mount(mailAndCalendar({ syncedServices: ["Mail"] }));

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
		const mounted = await mount(
			mailAndCalendar({ syncedServices: ["Mail"] }),
			() => httpError(400, REFUSAL),
		);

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

	it("switches mail off after the question and restores it when the server refuses", async () => {
		const mounted = await mount(
			mailAndCalendar({ syncedServices: ["Mail", "Calendar"] }),
			() => httpError(400, REFUSAL),
		);

		await turnMailOff(mounted);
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
		const mounted = await mount(
			mailAndCalendar({ syncedServices: ["Mail"] }),
			(call) => answer(call),
		);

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

	it("asks for a sign-in when the provider doesn't share the calendar yet", async () => {
		const mounted = await mount(
			mailAndCalendar(
				{ syncedServices: ["Mail"] },
				{ grantedServices: ["Mail"] },
			),
		);
		mounted.click(switchFor(mounted, "calendar"));
		assert.deepEqual(asked[0]?.services, ["Mail", "Calendar"]);
		assert.equal(patches().length, 0);
	});

	it("switches the calendar of an app password account, and keeps the account", async () => {
		const mounted = await mount(appPassword(googleSignIn()), () => undefined);
		mounted.click(switchFor(mounted, "calendar"));
		assert.doesNotMatch(mounted.text(), /Remove the sign-in/);
		await mounted.waitFor(() => /Remove the sign-in/.test(mounted.text()));
		mounted.click(switchFor(mounted, "calendar"));
		await mounted.waitFor(() => patches().length === 2, "the second save");
		assert.deepEqual(
			patches().map(({ body }) => body),
			[{ syncedServices: ["Mail"] }, { syncedServices: ["Mail", "Calendar"] }],
		);
	});

	it("turns the mail of an app password account on again without a sign-in", async () => {
		const mounted = await mount({
			...appPassword(googleSignIn()),
			syncedServices: ["Calendar"],
		});
		mounted.click(switchFor(mounted, "mail"));
		await mounted.waitFor(() => patches().length === 1, "the save");
		assert.equal(asked.length, 0);
	});

	it("says nothing of an ended sign-in that nothing uses", async () => {
		const mounted = await mount({
			...appPassword(googleSignIn({ state: "Ended" })),
			syncedServices: ["Mail"],
		});
		assert.doesNotMatch(mounted.text(), /ended the sign-in/);
	});

	it("doesn't say that mail works while it is off", async () => {
		const mounted = await mount({
			...appPassword(googleSignIn({ state: "Ended" })),
			syncedServices: ["Calendar"],
		});
		assert.match(mounted.text(), /ended the sign-in/);
		assert.doesNotMatch(mounted.text(), /Your mail still works/);
	});

	it("switches a service off and says nothing about it", async () => {
		const mounted = await mount(
			mailAndCalendar({ syncedServices: ["Mail", "Calendar"] }),
			() => undefined,
		);
		await turnMailOff(mounted);
		await mounted.waitFor(() => checked(mounted, "mail") === "false");
		assert.doesNotMatch(mounted.text(), /Undo|Stopped syncing/);
	});

	it("leaves mail on when the question is cancelled", async () => {
		const mounted = await mount(mailAndCalendar());
		mounted.click(switchFor(mounted, "mail"));
		await mounted.waitFor(() => /Turn mail off\?/.test(mounted.text()));
		mounted.click(mounted.byText("button", "Cancel"));
		await mounted.waitFor(() => !/Turn mail off\?/.test(mounted.text()));
		assert.equal(patches().length, 0);
		assert.equal(checked(mounted, "mail"), "true");
	});

	for (const [why, state, keeps] of [
		["the server took its sign-in", {}, false],
		["its password is refused", { lastError: "Invalid credentials" }, true],
		["its sign-in ended", { connectionState: "reauth_required" }, true],
		[
			"Remit never read it",
			{ connectionState: "not_authenticated", lastSyncAt: undefined },
			false,
		],
	] as const) {
		it(`says that the copy ${keeps ? "stays" : "may go"} when ${why}`, async () => {
			const mounted = await mount(
				mailAndCalendar({ ...state, syncedServices: ["Calendar"] }),
			);
			assert.equal(
				mounted.text().includes("Remit couldn't reach this mailbox"),
				keeps,
			);
			assert.equal(
				mounted.text().includes("Remit may remove its own copy"),
				!keeps,
			);
		});
	}

	it("routes switching off the last service to removing the account", async () => {
		let removals = 0;
		const mounted = await mount(
			mailAndCalendar({ syncedServices: ["Mail"] }),
			hang,
			() => {
				removals += 1;
			},
		);

		mounted.click(switchFor(mounted, "mail"));

		assert.equal(removals, 1);
		assert.equal(patches().length, 0);
	});
});

describe("AccountMailAge (reader#2199)", () => {
	// What goes to the server holds the offset of the time zone here.
	process.env.TZ = "Europe/Amsterdam";

	const startFrom = (mounted: DomHarness, day: string) => {
		const field = mounted.query<HTMLInputElement>('input[type="date"]');
		assert.ok(field, "expected the start date");
		mounted.type(field, day);
	};

	it("saves the date alone, and shows Save only while it differs", async () => {
		const mounted = await mount(
			{ ...appPassword(), imapHost: "imap.example.com" },
			() => undefined,
		);
		assert.doesNotMatch(mounted.text(), /Save/);

		startFrom(mounted, "2025-12-28");
		mounted.click(mounted.byText("button", "Save"));
		await mounted.waitFor(() => !/Save/.test(mounted.text()), "the save");
		assert.deepEqual(
			patches().map(({ body }) => body),
			[{ syncFrom: "2025-12-28T00:00:00+01:00" }],
		);
	});

	it("goes back to all mail with an empty date", async () => {
		const mounted = await mount(
			mailAndCalendar({ syncFrom: "2025-12-28T00:00:00+01:00" }),
		);
		const [all] = mounted.queryAll('[role="radio"]');
		assert.ok(all);
		mounted.click(all);
		mounted.click(mounted.byText("button", "Save"));
		await mounted.waitFor(() => patches().length === 1, "the save");
		assert.deepEqual(patches()[0]?.body, { syncFrom: "" });
	});

	it("asks nothing when the server doesn't say from when", async () => {
		const mounted = await mount(mailAndCalendar({ syncFrom: undefined }));
		assert.ok(switchFor(mounted, "mail"));
		assert.equal(mounted.query('[role="radio"]'), null);
	});

	it("leaves its heading out too for an account without switches", async () => {
		const imap = { ...appPassword(), imapHost: "imap.example.com" };
		const headings = (mounted: DomHarness) =>
			mounted.queryAll("p").filter((p) => p.textContent === "Mail").length;
		assert.equal(headings(await mount(imap)), 1);
		harness?.close();
		http?.restore();
		assert.equal(headings(await mount({ ...imap, syncFrom: undefined })), 0);
	});

	it("doesn't save without a date", async () => {
		const mounted = await mount(mailAndCalendar());
		const [, limited] = mounted.queryAll('[role="radio"]');
		assert.ok(limited);
		mounted.click(limited);
		mounted.click(mounted.byText("button", "Save"));
		assert.match(mounted.text(), /Choose a date from 1970 up to today/);
		assert.deepEqual(patches(), []);
	});

	it("keeps what was typed when the server refuses it", async () => {
		const mounted = await mount(mailAndCalendar(), () =>
			httpError(400, REFUSAL),
		);
		startFrom(mounted, "2025-12-28");
		mounted.click(mounted.byText("button", "Save"));
		await mounted.waitFor(
			() => mounted.text().includes(REFUSAL),
			"the refusal to show",
		);
		assert.match(mounted.text(), /Couldn't save how much mail to sync/);
		assert.match(mounted.text(), /Save/);
	});

	it("isn't there while mail is off", async () => {
		const mounted = await mount(
			mailAndCalendar({ syncedServices: ["Calendar"] }),
		);
		assert.equal(mounted.queryAll('[role="radio"]').length, 0);
	});
});
