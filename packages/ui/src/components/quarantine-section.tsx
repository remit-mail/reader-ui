import { CircleCheck, TriangleAlert } from "../icons.js";
import { QuarantineEntryRow } from "./quarantine-entry-row.js";
import type { QuarantineEntry } from "./quarantine-report.js";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert.js";

export interface QuarantineSectionProps {
	entries: readonly QuarantineEntry[];
	onCutBug: (entry: QuarantineEntry) => void;
}

/**
 * The quarantine list in settings.
 *
 * A message that could not be read was never written, so it cannot be found
 * anywhere else — this list is the only record that it existed. One entry is a
 * fact and reads as one. More than one is a pattern, and a pattern is a bug, so
 * it raises an alert.
 */
export function QuarantineSection({
	entries,
	onCutBug,
}: QuarantineSectionProps) {
	return (
		<section className="space-y-3">
			<header className="space-y-1">
				<h2 className="text-dense font-semibold text-foreground">
					Messages set aside
				</h2>
				<p className="text-xs text-muted-foreground">
					Mail Remit could not read is set aside here instead of being skipped,
					so nothing goes missing quietly. The rest of the folder keeps syncing.
					Recovering a set-aside message is a re-sync, not a per-row action.
				</p>
			</header>

			{entries.length === 0 && (
				<Alert role="status" className="*:[svg]:text-success">
					<CircleCheck aria-hidden="true" />
					<AlertDescription>
						Every message has been read successfully. Nothing is set aside.
					</AlertDescription>
				</Alert>
			)}

			{entries.length > 1 && (
				<Alert className="*:[svg]:text-warning">
					<TriangleAlert aria-hidden="true" />
					<AlertTitle>
						{`${entries.length} messages could not be read.`}
					</AlertTitle>
					<AlertDescription>
						More than one means something is wrong with how Remit reads mail,
						not with the mail. Reporting one of these gets it fixed.
					</AlertDescription>
				</Alert>
			)}

			{entries.length > 0 && (
				<ul className="rounded-md border border-border bg-card">
					{entries.map((entry) => (
						<QuarantineEntryRow
							key={entry.quarantineId}
							entry={entry}
							onCutBug={onCutBug}
						/>
					))}
				</ul>
			)}
		</section>
	);
}
