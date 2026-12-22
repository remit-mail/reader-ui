import { Copy, ExternalLink } from "../icons.js";
import { Button, ButtonLink } from "./button.js";
import { SidePanel } from "./side-panel.js";

export interface MessageReportPanelProps {
	report: string | null;
	onClose: () => void;
	/**
	 * Prefilled new-issue URL, built by the app's shared bug-report helper so
	 * the URL budget and the repository constant stay in one place.
	 */
	issueUrl: string;
	onCopy: (report: string) => void;
}

/**
 * The report, in full, before it goes anywhere. Filing opens the user's own
 * GitHub session with the issue prefilled — Remit never posts on their behalf,
 * and nothing is sent that is not on this screen.
 */
export function MessageReportPanel({
	report,
	onClose,
	issueUrl,
	onCopy,
}: MessageReportPanelProps) {
	if (report === null) return null;

	return (
		<SidePanel
			open
			onClose={onClose}
			title="Report this message"
			description="This is everything the report contains. It describes what went wrong with the message — never its contents, addresses, subject, attachment names, folder name, or the parser's own error text."
			footer={
				<>
					<ButtonLink
						external
						href={issueUrl}
						icon={<ExternalLink className="size-3.5" />}
					>
						Open on GitHub
					</ButtonLink>
					<Button
						variant="secondary"
						icon={<Copy className="size-3.5" />}
						onClick={() => onCopy(report)}
					>
						Copy report
					</Button>
					<Button variant="ghost" onClick={onClose}>
						Cancel
					</Button>
				</>
			}
		>
			<pre className="rounded-lg bg-muted p-4 text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">
				{report}
			</pre>
		</SidePanel>
	);
}
