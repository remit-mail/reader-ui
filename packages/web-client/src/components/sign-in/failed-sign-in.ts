import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import type { AccountService } from "@remit/ui";
import {
	SERVICES,
	type SignInProvider,
	type SignInTask,
	signInTask,
} from "../../lib/sign-in";
import { lookOf, servicesText } from "./provider-looks";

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
	{ key, name }: SignInProvider,
	failed: FailedSignIn,
	account: RemitImapAccountResponse | undefined,
): string => {
	const code = failed.oauthError.toLowerCase();
	const missing = missingOf(failed);
	if (code === "scope_not_granted" && missing.length > 0)
		return [
			`${name} didn't share your ${servicesText(missing)}.`,
			lookOf(key).missing,
		]
			.filter(Boolean)
			.join(" ");
	if (failed.accountId && failed.oauthEmail && account)
		return `You chose ${failed.oauthEmail}. Remit needs ${account.email}.`;
	if (code === "access_denied")
		return `You stopped at ${name}. Nothing changed in Remit.`;
	if (isAdminNeeded(code))
		return "Your organisation's admin needs to approve Remit. Ask them to allow it, then sign in again.";
	return `Signing in with ${name} didn't work. Nothing changed in Remit. (${failed.oauthError})`;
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
	if (!account)
		return {
			provider,
			email: failed.oauthEmail,
			services: provider.services,
			wrong,
		};
	const again = signInTask(provider, account, missingOf(failed));
	// Nothing was on through the sign-in yet, so the calendar was being added.
	const services: AccountService[] =
		again.services.length > 0 ? again.services : ["Calendar"];
	return { ...again, services, wrong };
};
