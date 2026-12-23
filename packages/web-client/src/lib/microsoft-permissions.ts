import type { AccountService } from "@remit/ui";

/**
 * The permissions each service needs at Microsoft, as `@remit/provider-microsoft`
 * has them on the server. Only for an account from a server that doesn't fill
 * `signIn.grantedServices` yet, so it goes with remit-mail/reader#1817, task 37.
 */
export const MICROSOFT_PERMISSIONS: Record<AccountService, string[]> = {
	Mail: [
		"https://outlook.office.com/IMAP.AccessAsUser.All",
		"https://outlook.office.com/SMTP.Send",
	],
	Calendar: ["https://graph.microsoft.com/Calendars.Read"],
};

export const hasMicrosoftPermissions = (
	service: AccountService,
	grantedScopes: string[],
): boolean => {
	const granted = grantedScopes.map((scope) => scope.toLowerCase());
	return MICROSOFT_PERMISSIONS[service].every((scope) =>
		granted.includes(scope.toLowerCase()),
	);
};
