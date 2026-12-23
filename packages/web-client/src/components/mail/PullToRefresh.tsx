import { PullToRefresh as FabricPullToRefresh } from "@remit/ui";
import type { ReactNode } from "react";

import { useTriggerSync } from "../../hooks/useTriggerSync";

interface PullToRefreshProps {
	accountId: string;
	children: ReactNode;
}

/** A pull syncs the account; while a sync runs, another pull starts none. */
export const PullToRefresh = ({ accountId, children }: PullToRefreshProps) => {
	const { triggerAsync, isPending } = useTriggerSync(accountId);

	return (
		<FabricPullToRefresh
			onRefresh={() => (isPending ? Promise.resolve() : triggerAsync())}
		>
			{children}
		</FabricPullToRefresh>
	);
};
