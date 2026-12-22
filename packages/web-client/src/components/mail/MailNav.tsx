/**
 * The folders sheet, where one pane fills the screen. Under the folders it
 * carries what the desktop's sidebar and top bar hold there: Settings, the bug
 * report and signing out.
 */

import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { buttonVariants, cn } from "@remit/ui";
import { LogOut, Settings } from "@remit/ui/icons";
import { useAuthProvider } from "../../auth/provider";
import { useWarningsAttention } from "../../hooks/useWarningsAttention";
import { NavLink } from "../../routing";
import { InstallApp } from "../install/InstallApp";
import { NavIconBadge } from "../NavIconBadge";
import { BugReportButton } from "../ui/BugReportButton";
import { MailSidebarAdapter } from "./MailSidebarAdapter";

interface MailNavProps {
	accounts: RemitImapAccountResponse[];
	/** For the actions that stay on the page; a link closes the sheet by leaving. */
	onClose: () => void;
}

export function MailNav({ accounts, onClose }: MailNavProps) {
	const { Account } = useAuthProvider();
	const settingsAttention = useWarningsAttention();

	return (
		<div className="flex flex-col gap-3">
			<MailSidebarAdapter accounts={accounts} variant="drawer" />
			<div className="grid border-t border-border pt-3">
				<NavLink
					to="/settings/accounts"
					className={cn(
						buttonVariants({ variant: "ghost" }),
						"min-h-11 justify-start",
					)}
				>
					<NavIconBadge label={settingsAttention}>
						<Settings />
					</NavIconBadge>
					Settings
				</NavLink>
				<InstallApp onInstall={onClose} />
				<BugReportButton />
				<Account>
					{({ signOut }) => (
						<button
							type="button"
							onClick={() => {
								onClose();
								signOut();
							}}
							className={cn(
								buttonVariants({ variant: "ghost" }),
								"min-h-11 justify-start",
							)}
							data-testid="sign-out-button"
						>
							<LogOut />
							Sign out
						</button>
					)}
				</Account>
			</div>
		</div>
	);
}
