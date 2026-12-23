import { LoaderCircle } from "../icons.js";
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from "./ui/empty.js";

/**
 * How far the mail sync has got, for the accounts feeding the list. `total` is
 * 0 while the server has not counted the mailbox yet, which is a real state
 * during the first seconds of a sync — not a missing number.
 */
export interface ListSyncProgress {
	synced: number;
	total: number;
}

export interface ListSyncingProps {
	sync: ListSyncProgress;
}

/**
 * An empty list whose accounts are still syncing. The plain empty state says
 * there is no mail, which during the first sync is a false statement about the
 * user's mail (#452).
 */
export function ListSyncing({ sync }: ListSyncingProps) {
	return (
		<Empty className="h-full" role="status" aria-live="polite">
			<EmptyHeader>
				<EmptyMedia variant="icon">
					<LoaderCircle className="animate-spin" aria-hidden="true" />
				</EmptyMedia>
				<EmptyTitle>Still syncing your mail</EmptyTitle>
				<EmptyDescription>{syncCopy(sync)}</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}

function syncCopy({ synced, total }: ListSyncProgress): string {
	if (total > 0) {
		return `${synced.toLocaleString()} of ${total.toLocaleString()} messages downloaded. This list fills in as they arrive.`;
	}
	return "Downloading your messages. This list fills in as they arrive.";
}
