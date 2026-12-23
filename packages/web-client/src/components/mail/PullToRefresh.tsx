import { PullToRefresh as FabricPullToRefresh } from "@remit/ui";
import type { ReactNode } from "react";

import { useTriggerSync } from "../../hooks/useTriggerSync";

interface PullToRefreshProps {
	/** Absent until the folder's account is known, and then a pull does nothing. */
	accountId: string | undefined;
	children: ReactNode;
}

/** A pull syncs the account; while a sync runs, another pull starts none. */
export const PullToRefresh = ({ accountId, children }: PullToRefreshProps) => {
	const { triggerAsync, isPending } = useTriggerSync();

	return (
		<FabricPullToRefresh
			onRefresh={() =>
				isPending || !accountId ? Promise.resolve() : triggerAsync(accountId)
			}
		>
			{children}
		</FabricPullToRefresh>
	);
};
