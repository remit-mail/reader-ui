import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	GOOGLE_WITH_MAIL as GOOGLE,
	NORTHWIND,
} from "../../mocks/story-frame/sign-in-world";
import { makeAccount } from "../../test-support/fixtures";
import { failedSignInTask } from "./failed-sign-in";

const alice = makeAccount({ accountId: "acc-1", email: "alice@example.org" });

describe("failedSignInTask", () => {
	it("says which service is missing", () => {
		const failed = {
			oauthError: "scope_not_granted",
			missingServices: "Calendar",
		};
		assert.equal(
			failedSignInTask(GOOGLE, failed, []).wrong,
			"Google didn't share your calendar.",
		);
	});

	it("goes back to the account that was meant when another one came back", () => {
		const task = failedSignInTask(
			GOOGLE,
			{
				oauthError: "other_account",
				oauthEmail: "bob@example.org",
				accountId: "acc-1",
			},
			[alice],
		);
		assert.equal(
			task.wrong,
			"You chose bob@example.org. Remit needs alice@example.org.",
		);
		assert.equal(task.account, alice);
		assert.deepEqual(task.services, ["Calendar"]);
	});

	it("finds an account it already has by its address", () => {
		const task = failedSignInTask(
			GOOGLE,
			{
				oauthError: "scope_not_granted",
				oauthEmail: "Alice@Example.org",
				missingServices: "Calendar",
			},
			[alice],
		);
		assert.equal(task.account, alice);
		assert.deepEqual(task.services, ["Calendar"]);
	});

	it("asks again what a new account is for", () => {
		const task = failedSignInTask(GOOGLE, { oauthError: "access_denied" }, [
			alice,
		]);
		assert.equal(task.account, undefined);
		assert.deepEqual(task.services, []);
		assert.equal(
			task.wrong,
			"You stopped at Google. Nothing changed in Remit.",
		);
	});

	it("keeps what was picked for a new account when the provider says it", () => {
		const task = failedSignInTask(
			GOOGLE,
			{ oauthError: "scope_not_granted", missingServices: "Calendar" },
			[],
		);
		assert.deepEqual(task.services, ["Calendar"]);
	});

	it("gives the provider's own help when its mail server refused, and the code without it", () => {
		const failed = { oauthError: "mail_login_failed" };
		const { mailHelp, ...olderLook } = NORTHWIND.look;
		assert.equal(
			failedSignInTask(NORTHWIND, failed, []).wrong,
			`Signing in with Northwind didn't work. Nothing changed in Remit. ${mailHelp}`,
		);
		assert.equal(
			failedSignInTask({ ...NORTHWIND, look: olderLook }, failed, []).wrong,
			"Signing in with Northwind didn't work. Nothing changed in Remit. (mail_login_failed)",
		);
	});

	it("sends a person to the admin, and gives any other code to report", () => {
		assert.match(
			failedSignInTask(GOOGLE, { oauthError: "admin_consent_required" }, [])
				.wrong ?? "",
			/admin needs to approve/,
		);
		assert.match(
			failedSignInTask(GOOGLE, { oauthError: "exchange_failed" }, []).wrong ??
				"",
			/\(exchange_failed\)/,
		);
	});
});
