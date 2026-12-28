import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { RemitImapAccountSignIn } from "@remit/api-http-client/types.gen.ts";
import { GOOGLE } from "../mocks/story-frame/sign-in-world";
import { makeAccount } from "../test-support/fixtures";
import {
	addedServicesOf,
	bringsCalendars,
	hasMail,
	signInTask,
} from "./sign-in";

const signIn: RemitImapAccountSignIn = {
	provider: "google",
	name: "Google",
	state: "Active",
	grantedServices: ["Calendar"],
	outsideClassification: "NotNeeded",
	openChanges: 0,
};

const mailOnly = makeAccount({
	accountId: "acc-mail",
	authType: "oauth",
	signIn: { ...signIn, grantedServices: ["Mail"] },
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
	syncedServices: ["Mail", "Calendar"],
	signIn,
});

describe("hasMail", () => {
	it("is false only for an account that never shared its mail", () => {
		assert.equal(hasMail(calendarOnly), false);
		assert.equal(hasMail(password), true);
		assert.equal(hasMail(passwordAndCalendar), true);
		assert.equal(
			hasMail({ ...mailOnly, syncedServices: ["Calendar"] }),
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
		assert.deepEqual(signInTask(GOOGLE, mailOnly).services, ["Mail"]);
		assert.deepEqual(signInTask(GOOGLE, password).services, ["Calendar"]);
	});

	it("adds a service to what is on, and knows which one is new", () => {
		const task = signInTask(GOOGLE, mailOnly, ["Calendar"]);
		assert.deepEqual(task.services, ["Mail", "Calendar"]);
		assert.deepEqual(addedServicesOf(task), ["Calendar"]);
		assert.deepEqual(addedServicesOf(signInTask(GOOGLE, calendarOnly)), []);
	});
});

describe("bringsCalendars", () => {
	it("is true while a sign-in shares calendars", () => {
		assert.equal(bringsCalendars(calendarOnly), true);
		assert.equal(bringsCalendars(passwordAndCalendar), true);
		assert.equal(
			bringsCalendars({ ...passwordAndCalendar, syncedServices: ["Mail"] }),
			false,
		);
		assert.equal(bringsCalendars(password), false);
		assert.equal(bringsCalendars(mailOnly), false);
		assert.equal(
			bringsCalendars({
				...calendarOnly,
				signIn: { ...signIn, state: "Ended" },
			}),
			false,
		);
	});
});
