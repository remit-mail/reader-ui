import { Bug } from "@remit/ui/icons";
import { openBugReport } from "../../lib/bug-report";

/**
 * The mobile drawer's bug-report row — a full-width labeled control beside
 * Settings, where an icon-only button would be unreachable and ambiguous
 * (#685). Above the drawer, the shell's top bar carries this action.
 */
export function BugReportButton() {
	return (
		<button
			type="button"
			onClick={openBugReport}
			className="flex w-full items-center gap-2 rounded-md px-2 py-1 min-h-11 text-sm text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
		>
			<Bug className="size-4 shrink-0" />
			<span className="flex-1 truncate text-left">Report a bug</span>
		</button>
	);
}
