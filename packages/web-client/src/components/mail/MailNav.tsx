/**
 * What the bar pulls up on a phone's mail list: every folder and label, and what
 * the desktop's sidebar and top bar hold there: Settings, the install offer, the
 * bug report and signing out.
 */

import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { buttonVariants, cn, DrawerRow } from "@remit/ui";
import { Bug, LogOut, Settings } from "@remit/ui/icons";
import { useAuthProvider } from "../../auth/provider";
import { useWarningsAttention } from "../../hooks/useWarningsAttention";
import { openBugReport } from "../../lib/bug-report";
import { isPlainClick } from "../../lib/plain-click";
import { NavLink, useLeavePanel } from "../../routing";
import { InstallAppRow } from "../install/InstallApp";
import { NavIconBadge } from "../NavIconBadge";
import { MailDrawerAdapter } from "./MailSidebarAdapter";

interface MailNavProps {
	accounts: RemitImapAccountResponse[];
	/** For the actions that stay on the page; a link closes the drawer by leaving. */
	onClose: () => void;
}

export function MailNav({ accounts, onClose }: MailNavProps) {
	const { Account } = useAuthProvider();
	return (
		<MailDrawerAdapter
			accounts={accounts}
			footer={
				<>
					<InstallAppRow onInstall={onClose} />
					<DrawerRow
						icon={<Bug />}
						label="Report a bug"
						onClick={openBugReport}
					/>
					<Account>
						{({ signOut }) => (
							<DrawerRow
								icon={<LogOut />}
								label="Sign out"
								onClick={() => {
									onClose();
									signOut();
								}}
							/>
						)}
					</Account>
				</>
			}
		/>
	);
}

/** Settings, in the drawer's title row. */
export function MailNavSettings() {
	const attention = useWarningsAttention();
	const leavePanel = useLeavePanel();
	return (
		<NavLink
			to="/settings/accounts"
			onClick={(event) => {
				if (isPlainClick(event)) leavePanel();
			}}
			aria-label={attention ? `Settings — ${attention}` : "Settings"}
			className={cn(
				buttonVariants({ variant: "ghost", size: "icon" }),
				"size-11 [&_svg]:size-5",
			)}
		>
			<NavIconBadge label={attention}>
				<Settings />
			</NavIconBadge>
		</NavLink>
	);
}
