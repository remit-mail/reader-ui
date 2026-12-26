import type { RemitImapFilterResponse } from "@remit/api-http-client/types.gen.ts";
import { Badge, Button, LabelChip, type LabelOption } from "@remit/ui";
import { Trash } from "@remit/ui/icons";
import { formatNumber } from "../../lib/format";
import type { FilterRunStatus } from "../../lib/organize/filter-run";
import {
	disabledReasonCopy,
	filterDisplayStatus,
	formatExpiresAt,
} from "../../lib/organize/filter-status";
import { NO_ACTION } from "../../lib/organize/organize-model";

const runStatusLine = (status: FilterRunStatus): string | undefined => {
	switch (status.kind) {
		case "queuing":
		case "running":
			return "Running over the inbox…";
		case "done":
			return [
				status.matched > 0
					? `Done. Filed ${status.applied} of ${status.matched} matching messages in the inbox.`
					: status.remaining > 0
						? "Nothing has matched yet."
						: `Done. Nothing ${status.isContinued ? "more" : "in the inbox"} matched.`,
				status.remaining > 0 &&
					`Up to ${formatNumber(status.remaining)} more may match. Run it again to go on.`,
			]
				.filter(Boolean)
				.join(" ");
		case "failed":
			return undefined;
	}
};

interface FiltersListProps {
	filters: RemitImapFilterResponse[];
	/** Resolve a destination mailbox id to a folder name for display. */
	mailboxName: (mailboxId: string) => string | undefined;
	/** Resolve a label id to its name/color for the applied-label chip (issue #26). */
	labelById: Map<string, LabelOption>;
	/** Open the row's rule in the editor (RFC 038 D6). */
	onEdit: (filterId: string) => void;
	onDelete: (filterId: string) => void;
	deletingFilterId?: string;
	onToggle: (filterId: string, enabled: boolean) => void;
	togglingFilterId?: string;
	/** Run the filter over the inbox now (#1354). */
	onRunNow: (filterId: string) => void;
	/** The filter the last Run now was for. */
	runFilterId?: string;
	/** How that run stands; a failure is reported above the list. */
	runStatus?: FilterRunStatus;
	/** Injected for deterministic status in tests; defaults to now. */
	now?: number;
}

/**
 * The account's standing filters, each opening its rule in the editor (RFC 038
 * D6). Expired temporary filters stay listed and are marked Expired distinctly
 * rather than hidden (RFC 034 Decision 1.2).
 */
export function FiltersList({
	filters,
	mailboxName,
	labelById,
	onEdit,
	onDelete,
	deletingFilterId,
	onToggle,
	togglingFilterId,
	onRunNow,
	runFilterId,
	runStatus,
	now = Date.now(),
}: FiltersListProps) {
	if (filters.length === 0) {
		return (
			<p className="py-6 text-dense text-muted-foreground">
				No filters yet. Select a few messages in the inbox and choose Organize
				to make one.
			</p>
		);
	}

	return (
		<ul className="divide-y divide-border rounded-md border border-border">
			{filters.map((filter) => {
				const status = filterDisplayStatus(filter, now);
				const expired = status === "Expired";
				const disabled = status === "Disabled";
				const reason = disabled ? disabledReasonCopy(filter) : undefined;
				const folder =
					filter.actionMailboxId !== NO_ACTION
						? mailboxName(filter.actionMailboxId)
						: undefined;
				const label =
					filter.actionLabelId !== NO_ACTION
						? labelById.get(filter.actionLabelId)
						: undefined;
				const expiresLabel = formatExpiresAt(filter.expiresAt);
				const run = runFilterId === filter.filterId ? runStatus : undefined;
				const busy = run?.kind === "queuing" || run?.kind === "running";
				const runLine = run ? runStatusLine(run) : undefined;
				const runnable =
					status === "Active" &&
					(filter.actionMailboxId !== NO_ACTION ||
						filter.actionLabelId !== NO_ACTION);

				return (
					<li
						key={filter.filterId}
						className="flex flex-wrap items-start gap-x-3 px-3 py-2.5 desktop:flex-nowrap"
					>
						<button
							type="button"
							onClick={() => onEdit(filter.filterId)}
							aria-label={`Edit filter ${filter.name}`}
							className="min-w-0 grow basis-full rounded-md text-left hover:opacity-80 desktop:basis-0"
						>
							<div className="flex items-center gap-2">
								<span
									className={`truncate text-dense font-medium ${
										expired || disabled
											? "text-muted-foreground"
											: "text-foreground"
									}`}
								>
									{filter.name}
								</span>
								<Badge
									variant={
										expired
											? "secondary"
											: disabled
												? "warning-light"
												: "success-light"
									}
								>
									{status}
								</Badge>
							</div>
							<p className="mt-0.5 text-xs text-faint">
								{folder ? `Moves matches to ${folder}` : "No move action"}
								{filter.scope === "Temporary" && expiresLabel
									? expired
										? ` · expired ${expiresLabel}`
										: ` · until ${expiresLabel}`
									: filter.scope === "Standing"
										? " · always"
										: ""}
							</p>
							{reason && (
								<p className="mt-0.5 text-xs text-warning">{reason}</p>
							)}
							{runLine && (
								<p
									role="status"
									className="mt-0.5 text-xs text-muted-foreground"
								>
									{runLine}
								</p>
							)}
							{label && (
								<div className="mt-1.5 flex flex-wrap gap-1.5">
									<LabelChip
										label={{
											labelId: label.id,
											name: label.name,
											color: label.color,
										}}
									/>
								</div>
							)}
						</button>
						{runnable && (
							<Button
								variant="ghost"
								size="sm"
								className="min-h-11 desktop:min-h-7"
								onClick={() => onRunNow(filter.filterId)}
								disabled={busy}
								aria-label={`Run now: filter ${filter.name}`}
							>
								{busy ? "Running…" : "Run now"}
							</Button>
						)}
						{!expired && (
							<Button
								variant="ghost"
								size="sm"
								className="min-h-11 desktop:min-h-7"
								onClick={() => onToggle(filter.filterId, disabled)}
								disabled={togglingFilterId === filter.filterId}
								aria-label={`${disabled ? "Turn on" : "Turn off"} filter ${filter.name}`}
							>
								{disabled ? "Turn on" : "Turn off"}
							</Button>
						)}
						<Button
							variant="ghost"
							size="icon-sm"
							className="size-11 desktop:size-7"
							onClick={(e) => {
								// By the second click of a double press the next filter has moved
								// up under the pointer. A key press counts 0.
								if (e.detail > 1) return;
								onDelete(filter.filterId);
							}}
							disabled={deletingFilterId === filter.filterId}
							aria-label={`Delete filter ${filter.name}`}
						>
							<Trash className="text-destructive" />
						</Button>
					</li>
				);
			})}
		</ul>
	);
}
