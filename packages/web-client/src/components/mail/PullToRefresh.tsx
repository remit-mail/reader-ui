import { PullToRefresh as FabricPullToRefresh } from "@remit/ui";
import type { ReactNode } from "react";

import { useTriggerSync } from "../../hooks/useTriggerSync";
import { useErrorBanners } from "../ui/error-banner-context";
import { buildMutationErrorBanner } from "../ui/error-banners";

interface PullToRefreshProps {
	/** Empty until the folder's account is known, and then a pull does nothing. */
	accountIds: readonly string[];
	children: ReactNode;
}

/** A pull syncs the accounts; while a sync runs, another pull starts none. */
export const PullToRefresh = ({ accountIds, children }: PullToRefreshProps) => {
	const { triggerAsync, isPending } = useTriggerSync();
	const { pushError } = useErrorBanners();

	const refresh = (): Promise<unknown> =>
		Promise.all(accountIds.map(triggerAsync)).catch((error) =>
			pushError({
				...buildMutationErrorBanner(
					"Couldn't check for new mail",
					"The mail server could not be asked.",
					error,
				),
				onRetry: () => void refresh(),
			}),
		);

	return (
		<FabricPullToRefresh
			onRefresh={() => (isPending ? Promise.resolve() : refresh())}
		>
			{children}
		</FabricPullToRefresh>
	);
};
