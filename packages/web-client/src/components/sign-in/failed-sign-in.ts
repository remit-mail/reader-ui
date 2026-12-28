import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import {
	newAccountTask,
	SERVICES,
	type SignInProvider,
	type SignInTask,
	servicesText,
	signInTask,
} from "../../lib/sign-in";

/** What the server puts in the address when a provider's sign-in failed. */
export interface FailedSignIn {
	oauthError: string;
	/** The mailbox that came back. */
	oauthEmail?: string;
	/** The account that was meant, when another mailbox came back. */
	accountId?: string;
	missingServices?: string;
}

const isAdminNeeded = (code: string): boolean =>
	["consent_required", "admin_consent", "interaction_required"].some((part) =>
		code.includes(part),
	);

const missingOf = ({ missingServices = "" }: FailedSignIn) => {
	const missing = missingServices.split(",");
	return SERVICES.filter((service) => missing.includes(service));
};

const wrongOf = (
	{ name, look }: SignInProvider,
	failed: FailedSignIn,
	account: RemitImapAccountResponse | undefined,
): string => {
	const code = failed.oauthError.toLowerCase();
	const missing = missingOf(failed);
	if (code === "scope_not_granted" && missing.length > 0)
		return `${name} didn't share your ${servicesText(missing)}.`;
	if (failed.accountId && failed.oauthEmail && account)
		return `You chose ${failed.oauthEmail}. Remit needs ${account.email}.`;
	if (code === "access_denied")
		return `You stopped at ${name}. Nothing changed in Remit.`;
	if (isAdminNeeded(code))
		return "Your organisation's admin needs to approve Remit. Ask them to allow it, then sign in again.";
	// An older server has no such help.
	const help = code === "mail_login_failed" ? look.mailHelp : undefined;
	return `Signing in with ${name} didn't work. Nothing changed in Remit. ${help ?? `(${failed.oauthError})`}`;
};

/** The sign-in a person does again, with what went wrong. */
export const failedSignInTask = (
	provider: SignInProvider,
	failed: FailedSignIn,
	accounts: RemitImapAccountResponse[],
): SignInTask => {
	const email = failed.oauthEmail?.toLowerCase();
	const account = accounts.find((candidate) =>
		failed.accountId
			? candidate.accountId === failed.accountId
			: candidate.email.toLowerCase() === email,
	);
	const wrong = wrongOf(provider, failed, account);
	const missing = missingOf(failed);
	if (account) return { ...signInTask(provider, account, missing), wrong };
	return {
		...newAccountTask(provider),
		email: failed.oauthEmail,
		// The provider shared nothing then, so this is all that was picked.
		...(missing.length > 0 && { services: missing }),
		wrong,
	};
};
