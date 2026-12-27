import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { RemitImapAccountSignIn } from "@remit/api-http-client/types.gen.ts";
import { makeAccount } from "../test-support/fixtures";
import {
	addedServicesOf,
	bringsCalendars,
	hasMail,
	openChangesText,
	providerOf,
	type SignInProvider,
	signInOf,
	signInTask,
} from "./sign-in";

const GOOGLE: SignInProvider = {
	key: "google",
	name: "Google",
	services: ["Calendar"],
};

const signIn: RemitImapAccountSignIn = {
	provider: "google",
	name: "Google",
	state: "Active",
	grantedServices: ["Calendar"],
	outsideClassification: "NotNeeded",
	openChanges: 0,
};

const oldMicrosoft = makeAccount({
	accountId: "acc-old",
	authType: "oauthMicrosoft",
	grantedScopes: [
		"https://outlook.office.com/IMAP.AccessAsUser.All",
		"https://outlook.office.com/SMTP.Send",
	],
});
const calendarOnly = makeAccount({
	accountId: "acc-calendar",
	authType: "oauth",
	syncedServices: ["Calendar"],
	signIn,
});
const password = makeAccount({ accountId: "acc-password" });
const passwordAndCalendar = makeAccount({
	accountId: "acc-both",
	syncedServices: ["Mail"],
	signIn,
});

describe("signInOf", () => {
	it("reads the services of an old Microsoft account from its permissions", () => {
		assert.deepEqual(signInOf(oldMicrosoft)?.grantedServices, ["Mail"]);
		assert.equal(signInOf(oldMicrosoft)?.state, "Active");
		assert.equal(
			signInOf({ ...oldMicrosoft, connectionState: "reauth_required" })?.state,
			"Ended",
		);
	});

	it("believes the server once it says it, also for Microsoft", () => {
		const filled = { ...signIn, provider: "microsoft", name: "Microsoft" };
		assert.equal(signInOf({ ...oldMicrosoft, signIn: filled }), filled);
	});

	it("is absent on a password account", () => {
		assert.equal(signInOf(password), undefined);
	});
});

describe("hasMail", () => {
	it("is false only for an account that never shared its mail", () => {
		assert.equal(hasMail(calendarOnly), false);
		assert.equal(hasMail(password), true);
		assert.equal(hasMail(passwordAndCalendar), true);
		assert.equal(
			hasMail({ ...oldMicrosoft, syncedServices: ["Calendar"] }),
			true,
			"mail that is turned off still counts",
		);
	});
});

describe("signInTask", () => {
	it("asks again for what is on through the sign-in, and not for password mail", () => {
		assert.deepEqual(signInTask(GOOGLE, passwordAndCalendar).services, [
			"Calendar",
		]);
		assert.deepEqual(signInTask(GOOGLE, oldMicrosoft).services, ["Mail"]);
		assert.deepEqual(signInTask(GOOGLE, password).services, ["Calendar"]);
	});

	it("adds a service to what is on, and knows which one is new", () => {
		const task = signInTask(GOOGLE, oldMicrosoft, ["Calendar"]);
		assert.deepEqual(task.services, ["Mail", "Calendar"]);
		assert.deepEqual(addedServicesOf(task), ["Calendar"]);
		assert.deepEqual(addedServicesOf(signInTask(GOOGLE, calendarOnly)), []);
	});
});

describe("bringsCalendars", () => {
	it("is true while a sign-in shares calendars that Remit reads", () => {
		assert.equal(bringsCalendars(calendarOnly), true);
		assert.equal(bringsCalendars(passwordAndCalendar), true);
		assert.equal(bringsCalendars(password), false);
		for (const other of [
			{ state: "Ended" },
			{ provider: "microsoft" },
		] as const)
			assert.equal(
				bringsCalendars({ ...calendarOnly, signIn: { ...signIn, ...other } }),
				false,
			);
	});
});

describe("providerOf", () => {
	it("keeps the provider of an account whose button is gone", () => {
		assert.deepEqual(providerOf(signIn, []), GOOGLE);
	});
});

describe("openChangesText", () => {
	it("counts what the provider may not have", () => {
		assert.equal(openChangesText(signIn), "");
		assert.equal(
			openChangesText({ ...signIn, openChanges: 1 }),
			"1 calendar change may not have reached Google.",
		);
		assert.equal(
			openChangesText({ ...signIn, openChanges: 2 }),
			"2 calendar changes may not have reached Google.",
		);
	});
});
