import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SignInProvider } from "../../lib/sign-in";
import { makeAccount } from "../../test-support/fixtures";
import { failedSignInTask } from "./failed-sign-in";

const GOOGLE: SignInProvider = {
	key: "google",
	name: "Google",
	services: ["Mail", "Calendar"],
};
const PROTON: SignInProvider = { ...GOOGLE, key: "proton", name: "Proton" };

const alice = makeAccount({ accountId: "acc-1", email: "alice@example.org" });

describe("failedSignInTask", () => {
	it("says which service is missing, and why where that is known", () => {
		const failed = {
			oauthError: "scope_not_granted",
			missingServices: "Calendar",
		};
		assert.equal(
			failedSignInTask(GOOGLE, failed, []).wrong,
			"Google didn't share your calendar. A box had no tick.",
		);
		assert.equal(
			failedSignInTask(PROTON, failed, []).wrong,
			"Proton didn't share your calendar.",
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

	it("starts a new account again with everything the provider has", () => {
		const task = failedSignInTask(GOOGLE, { oauthError: "access_denied" }, [
			alice,
		]);
		assert.equal(task.account, undefined);
		assert.deepEqual(task.services, ["Mail", "Calendar"]);
		assert.equal(
			task.wrong,
			"You stopped at Google. Nothing changed in Remit.",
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
