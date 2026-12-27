/**
 * The sign-in of an account with a provider, as every screen reads it. The
 * server's provider list and `account.signIn` say which providers there are, so
 * no screen tests for one. The three exceptions sit here: Microsoft's own button,
 * a Microsoft account from a server that doesn't fill `signIn` yet, and
 * `bringsCalendars`, because Remit reads no Microsoft calendar yet. All go with
 * remit-mail/reader#1817, task 37.
 */
import type {
	RemitImapAccountResponse,
	RemitImapAccountSignIn,
	RemitImapConfigDescriptionResponse,
	RemitImapSignInProvider,
} from "@remit/api-http-client/types.gen.ts";
import type { AccountService } from "@remit/ui";
import { hasMicrosoftPermissions } from "./microsoft-permissions";
import { PROVIDER_PRESETS } from "./provider-presets";

export type SignInProvider = RemitImapSignInProvider;

export const SERVICES: AccountService[] = ["Mail", "Calendar"];

/** Has a button of its own while the server's list doesn't hold it. */
export const MICROSOFT: SignInProvider = {
	key: "microsoft",
	name: "Microsoft",
	services: SERVICES,
};

/** An older server sends no list. */
export const signInProvidersOf = (
	config: Partial<RemitImapConfigDescriptionResponse> | undefined,
): SignInProvider[] => config?.signInProviders ?? [];

/** Every provider a person can sign in with, Microsoft's own button included. */
export const withMicrosoft = (providers: SignInProvider[]): SignInProvider[] =>
	providers.some(({ key }) => key === MICROSOFT.key)
		? providers
		: [...providers, MICROSOFT];

type SignedInAccount = Pick<
	RemitImapAccountResponse,
	"authType" | "connectionState" | "grantedScopes" | "signIn"
>;

/** A Microsoft account from a server that doesn't fill `signIn` yet. */
export const isOldMicrosoft = (
	account: Pick<SignedInAccount, "authType" | "signIn">,
): boolean => !account.signIn && account.authType === "oauthMicrosoft";

export const signInOf = (
	account: SignedInAccount,
): RemitImapAccountSignIn | undefined =>
	isOldMicrosoft(account)
		? {
				provider: MICROSOFT.key,
				name: MICROSOFT.name,
				state:
					account.connectionState === "reauth_required" ? "Ended" : "Active",
				grantedServices: SERVICES.filter((service) =>
					hasMicrosoftPermissions(service, account.grantedScopes),
				),
				outsideClassification: "NotNeeded",
				openChanges: 0,
			}
		: account.signIn;

/** The sign-in its mail comes in with. Absent when that is a password. */
export const mailSignInOf = (
	account: SignedInAccount,
): RemitImapAccountSignIn | undefined =>
	account.authType === "password" ? undefined : signInOf(account);

/**
 * False for an account that only ever shared its calendar. It has no folders,
 * no server settings and no sender. Mail that was turned off still counts.
 */
export const hasMail = (
	account: SignedInAccount & Pick<RemitImapAccountResponse, "syncedServices">,
): boolean =>
	!mailSignInOf(account) ||
	account.syncedServices.includes("Mail") ||
	Boolean(signInOf(account)?.grantedServices.includes("Mail"));

/** The accounts the mail screens show. */
export const mailAccountsOf = (
	config: Pick<RemitImapConfigDescriptionResponse, "accounts"> | undefined,
): RemitImapAccountResponse[] => (config?.accounts ?? []).filter(hasMail);

/**
 * The services that are on through the sign-in. A password account lists its mail
 * alone, so what its sign-in brings is what the provider shares.
 */
const signedInServicesOf = (
	account: SignedInAccount & Pick<RemitImapAccountResponse, "syncedServices">,
): AccountService[] =>
	mailSignInOf(account)
		? account.syncedServices
		: (account.signIn?.grantedServices ?? []);

/** Its sign-in brings calendars that Remit reads. */
export const bringsCalendars = (
	account: SignedInAccount & Pick<RemitImapAccountResponse, "syncedServices">,
): boolean => {
	const signIn = signInOf(account);
	return (
		signIn?.state === "Active" &&
		signIn.provider !== MICROSOFT.key &&
		signedInServicesOf(account).includes("Calendar")
	);
};

/** The provider that signed an account in, also when its button is gone. */
export const providerOf = (
	signIn: RemitImapAccountSignIn,
	providers: SignInProvider[],
): SignInProvider =>
	withMicrosoft(providers).find(({ key }) => key === signIn.provider) ?? {
		key: signIn.provider,
		name: signIn.name,
		services: signIn.grantedServices,
	};

/** The services an account has or can have through its provider. */
export const offeredServicesOf = (
	account: Pick<RemitImapAccountResponse, "syncedServices">,
	signIn: RemitImapAccountSignIn,
	provider: SignInProvider,
): AccountService[] =>
	SERVICES.filter((service) =>
		[provider.services, signIn.grantedServices, account.syncedServices].some(
			(services) => services.includes(service),
		),
	);

/** Said before the sign-in goes away. Empty when nothing is waiting. */
export const openChangesText = ({
	name,
	openChanges,
}: Pick<RemitImapAccountSignIn, "name" | "openChanges">): string => {
	if (openChanges === 0) return "";
	const changes =
		openChanges === 1 ? "1 calendar change" : `${openChanges} calendar changes`;
	return `${changes} may not have reached ${name}.`;
};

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
	/** The services to ask for. A new account starts with all of them. */
	services: AccountService[];
	/** What went wrong the last time. */
	wrong?: string;
}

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
	const granted = (account && signInOf(account)?.grantedServices) ?? [];
	return services.filter((service) => !granted.includes(service));
};
