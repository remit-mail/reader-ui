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
	mailServerOf,
	mailSignInOf,
	notOfferedText,
	providerOf,
	SERVICES,
	type SignInProvider,
	type SignInTask,
	sharedServicesOf,
	signedInServicesOf,
	signInTask,
} from "../../lib/sign-in";
import { AccountMailAge } from "./AccountMailAge";
import { AccountServices, ChooseCalendars } from "./AccountServices";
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

export interface AccountItemProps {
	account: RemitImapAccountResponse;
	/** The server's list. */
	providers: SignInProvider[];
	/** The calendars that come from this account. */
	calendars: RemitImapCalendarResponse[];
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
	onSignIn,
	onEdit,
	onChooseCalendars,
	onRemove,
}: AccountItemProps) {
	const mailSignIn = mailSignInOf(account);
	// Without a sign-in yet, its mail server says where a person can sign in.
	const provider = account.signIn
		? providerOf(account, providers)
		: providers.find(({ imapHosts }) => imapHosts.includes(account.imapHost));
	const signInName = (provider ?? account.signIn)?.name;
	const offered = SERVICES.filter((service) =>
		[provider?.services, sharedServicesOf(account)].some((services) =>
			services?.includes(service),
		),
	);
	const signInFor = (added: AccountService[] = []) => {
		if (provider) onSignIn(signInTask(provider, account, added));
	};
	const ended =
		account.signIn?.state === "Ended" && signedInServicesOf(account).length > 0
			? account.signIn
			: undefined;
	// An import leaves it like this. It has an error only after a password failed.
	const waitsForPassword = account.connectionState === "credentials_missing";
	const action: RowAction =
		account.lastError && !(ended && mailSignIn)
			? { label: "Reconnect", variant: "secondary", onClick: onEdit }
			: { label: "Manage", onClick: onEdit };

	return (
		<div className="space-y-2">
			<AccountHealthCard
				label={accountLabel(account)}
				email={account.email}
				connector={connectorOf(account)}
				checkedLabel={checkedLabelOf(account, calendars)}
				muted={Boolean(account.muted?.value)}
				// Not every refusal is one that a new sign-in clears: the admin of a
				// mail server can turn sending off.
				errorDetail={account.lastError}
				trailing={
					<RowActions
						actions={hasMail(account) ? [action] : []}
						destructive={{
							label: "Remove account",
							iconOnly: true,
							icon: <Trash className="size-3.5" />,
							onClick: onRemove,
						}}
					/>
				}
			>
				{signInName && offered.length > 1 ? (
					<AccountServices
						account={account}
						providerName={signInName}
						offered={offered}
						onAddService={(service) => signInFor([service])}
						// Only a provider whose calendars arrive here has any to choose.
						onChooseCalendars={
							calendars.length > 0 ? onChooseCalendars : undefined
						}
						onRemoveAccount={onRemove}
					/>
				) : hasMail(account) ? (
					account.syncFrom !== undefined && (
						<>
							<p className="text-sm font-medium">Mail</p>
							<AccountMailAge account={account} />
						</>
					)
				) : (
					<ChooseCalendars onClick={onChooseCalendars} />
				)}
			</AccountHealthCard>
			{ended && (
				<FailureAlert
					title={`${ended.name} ended the sign-in.`}
					error={[
						provider ? "Sign in again to go on." : notOfferedText(ended.name),
						!mailSignIn &&
							account.syncedServices.includes("Mail") &&
							"Your mail still works.",
					]
						.filter(Boolean)
						.join(" ")}
					onRetry={provider && (() => signInFor())}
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
		</div>
	);
}
