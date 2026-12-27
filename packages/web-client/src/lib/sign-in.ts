/**
 * The sign-in of an account with a provider, as every screen reads it. The
 * server's provider list and `account.signIn` say which providers there are and
 * what they do, so no screen tests for one.
 */
import type {
	RemitImapAccountResponse,
	RemitImapAccountSignIn,
	RemitImapConfigDescriptionResponse,
	RemitImapSignInProvider,
} from "@remit/api-http-client/types.gen.ts";
import type { AccountService } from "@remit/ui";
import { PROVIDER_PRESETS } from "./provider-presets";

export type SignInProvider = RemitImapSignInProvider;

export const SERVICES: AccountService[] = ["Mail", "Calendar"];

/** "mail", "calendar" or "mail and calendar". */
export const servicesText = (services: AccountService[]): string =>
	services.map((service) => service.toLowerCase()).join(" and ");

type SignedInAccount = Pick<
	RemitImapAccountResponse,
	"authType" | "signIn" | "syncedServices"
>;

/** The sign-in its mail comes in with. Absent when that is a password. */
export const mailSignInOf = (
	account: Pick<SignedInAccount, "authType" | "signIn">,
): RemitImapAccountSignIn | undefined =>
	account.authType === "password" ? undefined : account.signIn;

/**
 * False for an account that only ever shared its calendar. It has no folders,
 * no server settings and no sender. Mail that was turned off still counts.
 */
export const hasMail = (account: SignedInAccount): boolean =>
	!mailSignInOf(account) ||
	account.syncedServices.includes("Mail") ||
	Boolean(account.signIn?.grantedServices.includes("Mail"));

/** What can go on without a new sign-in. An app password brings its mail. */
export const sharedServicesOf = (
	account: Pick<SignedInAccount, "authType" | "signIn">,
): AccountService[] =>
	SERVICES.filter(
		(service) =>
			(service === "Mail" && !mailSignInOf(account)) ||
			account.signIn?.grantedServices.includes(service),
	);

/** The accounts the mail screens show. */
export const mailAccountsOf = (
	config: Pick<RemitImapConfigDescriptionResponse, "accounts"> | undefined,
): RemitImapAccountResponse[] => (config?.accounts ?? []).filter(hasMail);

/** What is on through the sign-in. An app password brings its mail by itself. */
export const signedInServicesOf = (
	account: SignedInAccount,
): AccountService[] =>
	mailSignInOf(account)
		? account.syncedServices
		: account.syncedServices.filter((service) => service !== "Mail");

export const bringsCalendars = (account: SignedInAccount): boolean =>
	account.signIn?.state === "Active" &&
	signedInServicesOf(account).includes("Calendar");

/** Absent when nobody can sign in with it here: the operator has no client. */
export const providerOf = (
	account: Pick<SignedInAccount, "signIn">,
	providers: SignInProvider[] = [],
): SignInProvider | undefined =>
	providers.find(({ key }) => key === account.signIn?.provider);

export const notOfferedText = (name: string): string =>
	`Nobody can sign in with ${name} on this Remit yet.`;

/** The preset of the mail server an account uses. */
export const mailServerOf = (
	account: Pick<RemitImapAccountResponse, "imapHost">,
) => PROVIDER_PRESETS.find(({ imap }) => imap.host === account.imapHost);

/** What a person does at a provider's page, and for which account. */
export interface SignInTask {
	provider: SignInProvider;
	/** Absent for an account that Remit doesn't have yet. */
	account?: RemitImapAccountResponse;
	/** The address that came back, when Remit doesn't have the account. */
	email?: string;
	/** The services to ask for. Empty when a person still has to choose. */
	services: AccountService[];
	/** What went wrong the last time. */
	wrong?: string;
}

/** For an account that Remit doesn't have yet. A single service is no choice. */
export const newAccountTask = (provider: SignInProvider): SignInTask => ({
	provider,
	services: provider.services.length > 1 ? [] : provider.services,
});

/**
 * Signs in for the services that are on, and for one more when it is given. An
 * account with none on through a sign-in was adding its calendar.
 */
export const signInTask = (
	provider: SignInProvider,
	account: RemitImapAccountResponse,
	added: AccountService[] = [],
): SignInTask => {
	const asked = [...signedInServicesOf(account), ...added];
	return {
		provider,
		account,
		services:
			asked.length > 0
				? SERVICES.filter((service) => asked.includes(service))
				: ["Calendar"],
	};
};

/** What this sign-in gives an account that it doesn't have yet. */
export const addedServicesOf = ({
	account,
	services,
}: Pick<SignInTask, "account" | "services">): AccountService[] => {
	const granted = account?.signIn?.grantedServices ?? [];
	return services.filter((service) => !granted.includes(service));
};
