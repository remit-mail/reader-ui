import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { ConfirmPrompt } from "@remit/ui";
import { hasMail, openChangesText, signInOf } from "../../lib/sign-in";
import { inlineLink } from "../../routing";
import { lookOf } from "../sign-in/provider-looks";

/** Asks before an account goes, and says only what it has in Remit. */
export function RemoveAccountPrompt({
	account,
	hasCalendars,
	isBusy,
	onConfirm,
	onCancel,
}: {
	/** Absent while nothing is asked. */
	account: RemitImapAccountResponse | undefined;
	/** Calendars that come from this account are in Remit. */
	hasCalendars: boolean;
	isBusy: boolean;
	onConfirm: () => void;
	onCancel: () => void;
}) {
	const signIn = account && signInOf(account);
	const mail = account && hasMail(account);
	const goes = !mail
		? "Its calendars go"
		: hasCalendars
			? "Its mail and calendars go"
			: "Its mail goes";
	const openChanges = signIn && openChangesText(signIn);
	const appsUrl = signIn && lookOf(signIn.provider).appsUrl;
	return (
		<ConfirmPrompt
			isOpen={!!account}
			title="Remove this account?"
			confirmLabel={isBusy ? "Removing…" : "Remove"}
			destructive
			isBusy={isBusy}
			onConfirm={onConfirm}
			onCancel={onCancel}
		>
			{account && (
				<>
					<p className="text-sm font-medium wrap-anywhere">{account?.email}</p>
					<ul className="list-outside list-disc space-y-1 pl-5 text-sm text-muted-foreground">
						<li>{goes} from Remit.</li>
						<li>Nothing changes at {signIn?.name ?? "your mail provider"}.</li>
						{openChanges && (
							<li className="font-medium text-foreground">{openChanges}</li>
						)}
					</ul>
					{appsUrl && (
						<p className="text-sm text-muted-foreground">
							{signIn?.name} keeps Remit on{" "}
							<a
								href={appsUrl}
								target="_blank"
								rel="noreferrer"
								className={inlineLink}
							>
								its list of apps
							</a>
							. You can take it off there.
						</p>
					)}
				</>
			)}
		</ConfirmPrompt>
	);
}
