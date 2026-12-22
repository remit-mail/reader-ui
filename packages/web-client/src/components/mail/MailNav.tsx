/**
 * MailNav — the nav slot for AppShellSlotted.
 *
 * Renders a single "Mailboxes" navigation landmark. The kit shows this
 * node either as a persistent pane (≥1024px) or inside its own slide-over
 * Dialog (narrow) — never both — so there is exactly one nav landmark at
 * any width. Below 1024px the slide-over also carries a Settings +
 * bug-report footer (#685), since the mobile layout has no message toolbar
 * to host them.
 */
import type { RemitImapAccountResponse } from "@remit/api-http-client/types.gen.ts";
import { useAppShellLayout } from "@remit/ui";
import { LogOut, Settings } from "@remit/ui/icons";
import { useAuthProvider } from "../../auth/provider";
import { useWarningsAttention } from "../../hooks/useWarningsAttention";
import { NavLink } from "../../routing";
import { InstallApp } from "../install/InstallApp";
import { BugReportButton } from "../ui/BugReportButton";
import { MailSidebarAdapter } from "./MailSidebarAdapter";

interface MailNavProps {
	accounts: RemitImapAccountResponse[];
	onMailboxSelect?: () => void;
}

export function MailNav({ accounts, onMailboxSelect }: MailNavProps) {
	const { Account } = useAuthProvider();
	const layout = useAppShellLayout();
	const isPane = layout?.showNavPane ?? true;
	const settingsAttention = useWarningsAttention();

	if (isPane) {
		return (
			<div className="flex h-full flex-col bg-muted">
				<div className="min-h-0 flex-1">
					<MailSidebarAdapter accounts={accounts} />
				</div>
				<InstallApp />
			</div>
		);
	}

	return (
		<div className="flex h-full flex-col">
			<div className="flex-1 overflow-y-auto">
				<MailSidebarAdapter
					accounts={accounts}
					onMailboxSelect={onMailboxSelect}
					variant="drawer"
				/>
			</div>
			<div className="border-t border-border px-2 py-2">
				<NavLink
					to="/settings/accounts"
					onClick={onMailboxSelect}
					className="min-h-11 text-sm"
				>
					<span className="relative inline-flex">
						<Settings className="size-4 shrink-0" />
						{settingsAttention && (
							<span
								role="img"
								aria-label={settingsAttention}
								className="absolute -top-1 -right-1 size-2 rounded-full bg-link"
							/>
						)}
					</span>
					<span className="flex-1 truncate text-left">Settings</span>
				</NavLink>
				<InstallApp onInstall={onMailboxSelect} />
				<BugReportButton />
				<Account>
					{({ signOut }) => (
						<button
							type="button"
							onClick={() => {
								onMailboxSelect?.();
								signOut();
							}}
							className="flex min-h-11 w-full items-center gap-2 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
							data-testid="sign-out-button"
						>
							<LogOut className="size-4 shrink-0" />
							<span className="flex-1 truncate text-left">Sign out</span>
						</button>
					)}
				</Account>
			</div>
		</div>
	);
}
