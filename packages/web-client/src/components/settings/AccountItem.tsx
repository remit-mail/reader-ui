import type {
	RemitImapAccountResponse,
	RemitImapCalendarResponse,
} from "@remit/api-http-client/types.gen.ts";
import {
	AccountHealthCard,
	type AccountService,
	Button,
	FailureAlert,
	type RowAction,
	RowActions,
	SeverityAlert,
} from "@remit/ui";
import { Trash } from "@remit/ui/icons";
import { formatRelativeTime } from "../../lib/format";
import {
	hasMail,
	isOldMicrosoft,
	mailServerOf,
	mailSignInOf,
	offeredServicesOf,
	providerOf,
	type SignInProvider,
	type SignInTask,
	signInOf,
	signInTask,
} from "../../lib/sign-in";
import { lookOf } from "../sign-in/provider-looks";
import { AccountCalendar } from "./AccountCalendar";
import { AccountServices } from "./AccountServices";
import { SpecialFolderPrompt } from "./SpecialFolderPrompt";

/**
 * Derive a friendly primary label from the email's local part so the card
 * doesn't print the same address twice (label primary, email secondary). Falls
 * back to the full email if the local part is empty.
 */
function deriveLabel(email: string): string {
	const local = email.split("@")[0] ?? "";
	if (!local) return email;
	return local
		.split(/[._-]+/)
		.filter(Boolean)
		.map((part) => part.charAt(0).toUpperCase() + part.slice(1))
		.join(" ");
}

/**
 * The user-chosen display name when set, otherwise a label derived from the
 * email address.
 */
const accountLabel = (account: RemitImapAccountResponse): string =>
	account.displayName?.trim() || deriveLabel(account.email);

/** Where its mail or calendar comes from. */
const connectorOf = (account: RemitImapAccountResponse): string => {
	const signIn = mailSignInOf(account);
	if (!signIn) return mailServerOf(account)?.label ?? "IMAP";
	return hasMail(account) ? signIn.name : `${signIn.name} Calendar`;
};

const checkedLabelOf = (
	account: RemitImapAccountResponse,
	calendars: RemitImapCalendarResponse[],
): string => {
	const checkedAt = hasMail(account)
		? account.lastSyncAt
		: Math.max(0, ...calendars.map((one) => one.subscriptionCheckedAt));
	const relative = checkedAt ? formatRelativeTime(checkedAt) : "";
	return relative ? `checked ${relative}` : "not checked yet";
};

/** What is wrong, when the sign-in with the provider isn't what ended. */
const errorDetailOf = (
	account: RemitImapAccountResponse,
): string | undefined => {
	// What the mail server said, when it said anything. Not every refusal that
	// fences an account is one a new sign-in clears — "SmtpClientAuthentication is
	// disabled" is a tenant setting — so the stored reason outranks the generic one.
	if (account.connectionState === "reauth_required")
		return account.lastError ?? "Re-authentication required";
	return account.lastError;
};

export interface AccountItemProps {
	account: RemitImapAccountResponse;
	/** The server's list. */
	providers: SignInProvider[];
	/** The calendars that come from this account. */
	calendars: RemitImapCalendarResponse[];
	/** An old Microsoft account is on its way to Microsoft's page. */
	reconnecting: boolean;
	onReconnect: () => void;
	onSignIn: (task: SignInTask) => void;
	onEdit: () => void;
	onChooseCalendars: () => void;
	onRemove: () => void;
}

/** One account in the settings: how it is, and what a person can do with it. */
export function AccountItem({
	account,
	providers,
	calendars,
	reconnecting,
	onReconnect,
	onSignIn,
	onEdit,
	onChooseCalendars,
	onRemove,
}: AccountItemProps) {
	const signIn = signInOf(account);
	const mailSignIn = mailSignInOf(account);
	const provider = signIn && providerOf(signIn, providers);
	const offered =
		mailSignIn && provider
			? offeredServicesOf(account, mailSignIn, provider)
			: [];
	const signInAgain = () => {
		if (provider) onSignIn(signInTask(provider, account));
	};
	const addService = (service: AccountService) => {
		if (provider) onSignIn(signInTask(provider, account, [service]));
	};
	const ended = account.signIn?.state === "Ended" ? account.signIn : undefined;
	// The alert below the card says it, in place of the server's own words.
	const mailEnded = Boolean(ended && mailSignIn);
	// An import leaves it like this. Nothing is broken, so it has no error.
	const waitsForPassword = account.connectionState === "credentials_missing";
	const errorDetail =
		mailEnded || waitsForPassword ? undefined : errorDetailOf(account);

	const primaryAction = (): RowAction | undefined => {
		if (!hasMail(account)) return undefined;
		if (mailEnded) return { label: "Manage", onClick: onEdit };
		if (mailSignIn && account.connectionState === "reauth_required")
			return {
				label: "Reconnect",
				variant: "secondary",
				busy: reconnecting,
				busyLabel: "Redirecting…",
				onClick: isOldMicrosoft(account) ? onReconnect : signInAgain,
			};
		if (errorDetail)
			return { label: "Reconnect", variant: "secondary", onClick: onEdit };
		return { label: "Manage", onClick: onEdit };
	};
	const action = primaryAction();

	return (
		<div className="space-y-2">
			<AccountHealthCard
				label={accountLabel(account)}
				email={account.email}
				connector={connectorOf(account)}
				checkedLabel={checkedLabelOf(account, calendars)}
				muted={Boolean(account.muted?.value)}
				errorDetail={errorDetail}
				trailing={
					<RowActions
						actions={action && [action]}
						destructive={{
							label: "Remove account",
							iconOnly: true,
							icon: <Trash className="size-3.5" />,
							onClick: onRemove,
						}}
					/>
				}
			/>
			{ended && (
				<FailureAlert
					title={`${ended.name} ended the sign-in.`}
					error={[
						"Sign in again to go on.",
						ended.openChanges > 0 && "Your changes are kept until then.",
						mailSignIn
							? hasMail(account) && lookOf(ended.provider).ended
							: "Your mail still works.",
					]
						.filter(Boolean)
						.join(" ")}
					onRetry={signInAgain}
					retryLabel="Sign in again"
				/>
			)}
			{waitsForPassword && (
				<SeverityAlert
					severity="warning"
					title="This account needs its password."
					error="A config file carries no passwords. Enter it here to get new mail. The mail Remit already has stays."
				>
					<Button
						size="sm"
						variant="secondary"
						className="min-h-11 desktop:min-h-7"
						onClick={onEdit}
					>
						Enter password
					</Button>
				</SeverityAlert>
			)}
			<SpecialFolderPrompt account={account} />
			{mailSignIn && offered.length > 1 ? (
				<AccountServices
					account={account}
					signIn={mailSignIn}
					offered={offered}
					onAddService={isOldMicrosoft(account) ? undefined : addService}
					// Only a provider whose calendars arrive here has any to choose.
					onChooseCalendars={
						calendars.length > 0 ? onChooseCalendars : undefined
					}
					onRemoveAccount={onRemove}
				/>
			) : (
				<AccountCalendar
					account={account}
					providers={providers}
					onChooseCalendars={onChooseCalendars}
					onSignIn={onSignIn}
				/>
			)}
		</div>
	);
}
