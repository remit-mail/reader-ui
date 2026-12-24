import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { formatErrorMessage } from "@remit/ui";
import { codedApiErrorBody } from "../../lib/api";
import { NetworkError } from "../../lib/network-error";

/**
 * Default SMTP defaults applied when auto-filling from IMAP at save time.
 *
 * STARTTLS on port 587 is the standard for almost every provider that
 * exposes both IMAP and SMTP under the same domain (Gmail, Fastmail,
 * Outlook, generic IMAP+SMTP hosts). Users with a different setup can
 * still override before saving — auto-fill never overwrites a value the
 * user already typed.
 */
const DEFAULT_SMTP_PORT = 587;
const DEFAULT_SMTP_TLS = false;
const DEFAULT_SMTP_STARTTLS = true;

/**
 * Derive an SMTP hostname from an IMAP hostname using the convention
 * `imap.example.com` -> `smtp.example.com`. If the host does not start
 * with the `imap.` prefix it is returned as-is so the caller can decide
 * whether to use it.
 */
export const deriveSmtpHostFromImap = (imapHost: string): string =>
	imapHost.replace(/^imap\./i, "smtp.");

interface SmtpAutoFillInput {
	imapHost: string;
	smtpHost?: string;
	smtpPort?: number;
	smtpTls?: boolean;
	smtpStartTls?: boolean;
}

interface SmtpAutoFillOutput {
	smtpHost: string;
	smtpPort: number;
	smtpTls: boolean;
	smtpStartTls: boolean;
}

/**
 * Compute the SMTP fields that should replace the user's current values
 * when the SMTP host is blank but IMAP is filled. Returns `null` when
 * no auto-fill should happen — either because the user already provided
 * an SMTP host (we never overwrite explicit input) or because IMAP is
 * also blank (nothing to derive from).
 */
export const computeSmtpAutoFill = (
	values: SmtpAutoFillInput,
): SmtpAutoFillOutput | null => {
	const smtpHostTrimmed = values.smtpHost?.trim() ?? "";
	if (smtpHostTrimmed.length > 0) return null;

	const imapHostTrimmed = values.imapHost.trim();
	if (imapHostTrimmed.length === 0) return null;

	return {
		smtpHost: deriveSmtpHostFromImap(imapHostTrimmed),
		smtpPort: DEFAULT_SMTP_PORT,
		smtpTls: DEFAULT_SMTP_TLS,
		smtpStartTls: DEFAULT_SMTP_STARTTLS,
	};
};

/**
 * `true` when a connection-test error message reads as an authentication
 * failure rather than a network/configuration problem. Mirrors the
 * keyword detection in the onboarding wizard so both surfaces agree on
 * what counts as "wrong credentials".
 */
export const isAuthError = (message: string | undefined): boolean => {
	const m = message?.toLowerCase() ?? "";
	return (
		m.includes("auth") ||
		m.includes("login") ||
		m.includes("535") ||
		m.includes("credential")
	);
};

/**
 * Append the per-provider app-password hint to an auth-failure error.
 * Preset providers reject the normal account password, which surfaces as
 * "wrong password"; the hint tells the user they need an app password.
 * Returns the original message unchanged when it is not an auth error.
 */
export const appendAppPasswordHint = (
	message: string | undefined,
	hint: string | undefined,
): string | undefined => {
	if (!message) return message;
	if (!hint) return message;
	if (!isAuthError(message)) return message;
	return `${message} — ${hint}`;
};

/**
 * `true` when an account row should display the "Can't send mail —
 * configure SMTP" warning. RFC 032 Tier 2: send capability is the explicit
 * `smtpEnabled` marker, not inferred from `smtpHost` presence. Rows written
 * before this field existed coalesce to `false` (treated as missing), so
 * legacy accounts surface the same affordance as new ones.
 */
export const accountIsMissingSmtp = (account: {
	smtpEnabled?: boolean;
}): boolean => {
	return account.smtpEnabled !== true;
};

interface ServerFields {
	imapHost: string;
	imapPort: number;
	imapTls: boolean;
	imapStartTls: boolean;
	smtpHost?: string;
	smtpPort?: number;
	smtpTls?: boolean;
	smtpStartTls?: boolean;
}

/**
 * The servers a person changed since the form opened, each with all its
 * settings. Port and security say nothing without an SMTP server.
 */
export const changedServers = (
	{
		imapHost,
		imapPort,
		imapTls,
		imapStartTls,
		smtpHost,
		smtpPort,
		smtpTls,
		smtpStartTls,
	}: ServerFields,
	opened: Partial<ServerFields> = {},
): Partial<ServerFields> => {
	const imap = { imapHost, imapPort, imapTls, imapStartTls };
	const smtp = smtpHost
		? { smtpHost, smtpPort, smtpTls, smtpStartTls }
		: { smtpHost };
	const isChanged = (server: Partial<ServerFields>) =>
		Object.entries(server).some(
			([field, value]) => value !== opened[field as keyof ServerFields],
		);
	return {
		...(isChanged(imap) && imap),
		...(isChanged(smtp) && smtp),
	};
};

export const isPasswordRequiredRefusal = (error: unknown): boolean =>
	codedApiErrorBody(error)?.code === "account_password_required";

/** The browser's own words for a lost connection don't say what to do. */
export const whyItFailed = (error: unknown): string =>
	error instanceof NetworkError
		? "Remit didn't answer. Check your internet connection and try again."
		: formatErrorMessage(error);

/**
 * Derive the initial state of the "use different SMTP credentials" checkbox
 * from a persisted account. Returns true when the account stores an SMTP
 * username distinct from the IMAP username (i.e. the user previously opted
 * in to separate SMTP credentials).
 *
 * The API response intentionally omits the SMTP password, so `smtpUsername`
 * is the only available signal.
 */
export const deriveUseDifferentSmtpCreds = (
	account: Pick<RemitImapAccountResponse, "username"> & {
		smtpUsername?: string;
	},
): boolean => {
	const smtpUsername = account.smtpUsername?.trim();
	if (!smtpUsername) return false;
	return smtpUsername !== account.username;
};

/**
 * The field to open when the server asks for the password. With a login of its
 * own for sending, that needs its own password too.
 */
export const passwordToAskFor = (
	servers: Partial<ServerFields>,
	password: string | undefined,
	hasOwnSmtpLogin: boolean,
): "password" | "smtpPassword" =>
	hasOwnSmtpLogin && (password || servers.imapHost === undefined)
		? "smtpPassword"
		: "password";
