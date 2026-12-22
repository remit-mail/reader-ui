import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { Alert, AlertAction, AlertDescription, Button } from "@remit/ui";
import { TriangleAlert, X } from "@remit/ui/icons";
import { useState } from "react";
import { hasUnresolvedSpecialFolders } from "../../lib/special-folders";
import { SpecialFolderConfirmation } from "./SpecialFolderConfirmation";

/** Account-scoped preference in the same local settings storage as appearance. */
const dismissalKey = (account: RemitImapAccountResponse) =>
	`remit.specialFoldersDismissed.${account.accountConfigId}.${account.accountId}`;

export function SpecialFolderPrompt({
	account,
}: {
	account: RemitImapAccountResponse;
}) {
	const [dismissed, setDismissed] = useState(
		() =>
			typeof localStorage !== "undefined" &&
			localStorage.getItem(dismissalKey(account)) === "true",
	);
	const [choosing, setChoosing] = useState(false);
	if (
		dismissed ||
		!account.syncedServices.includes("Mail") ||
		!hasUnresolvedSpecialFolders(account.folderAppointments)
	)
		return null;
	const dismiss = () => {
		localStorage.setItem(dismissalKey(account), "true");
		setDismissed(true);
	};
	return (
		<div className="space-y-3">
			{choosing ? (
				<SpecialFolderConfirmation
					accountId={account.accountId}
					onComplete={dismiss}
					onCancel={() => setChoosing(false)}
				/>
			) : (
				<Alert className="*:[svg]:text-warning">
					<TriangleAlert aria-hidden="true" />
					<AlertDescription>
						<div>
							Confirm special folders for {account.email} so Remit uses the
							right folders for your mail.
						</div>
						<Button
							size="sm"
							variant="secondary"
							className="mt-2"
							onClick={() => setChoosing(true)}
						>
							Review folders
						</Button>
					</AlertDescription>
					<AlertAction>
						<Button
							size="icon-sm"
							variant="ghost"
							aria-label="Dismiss"
							onClick={dismiss}
						>
							<X />
						</Button>
					</AlertAction>
				</Alert>
			)}
		</div>
	);
}
