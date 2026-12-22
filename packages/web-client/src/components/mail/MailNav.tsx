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
	onMailboxSelect: () => void;
}

export function MailNav({ accounts, onMailboxSelect }: MailNavProps) {
	const { Account } = useAuthProvider();
	const settingsAttention = useWarningsAttention();

	return (
		<div className="flex flex-col gap-3">
			<MailSidebarAdapter
				accounts={accounts}
				onMailboxSelect={onMailboxSelect}
				variant="drawer"
			/>
			<div className="grid border-t border-border pt-3">
				<NavLink
					to="/settings/accounts"
					onClick={onMailboxSelect}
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
				<InstallApp onInstall={onMailboxSelect} />
				<BugReportButton />
				<Account>
					{({ signOut }) => (
						<button
							type="button"
							onClick={() => {
								onMailboxSelect();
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
