import { PullToRefresh as FabricPullToRefresh } from "@remit/ui";
import type { ReactNode } from "react";
import { useErrorBanners } from "../ui/error-banner-context";

/** A round over every account can take minutes, and the list hangs lower meanwhile. */
const LIST_WAITS_MS = 3000;

interface PullToRefreshProps {
	/** `refresh` of `useRefreshControl`. */
	onRefresh: () => Promise<string | undefined>;
	children: ReactNode;
}

/** A pull asks for new mail. */
export const PullToRefresh = ({ onRefresh, children }: PullToRefreshProps) => {
	const { pushError } = useErrorBanners();

	const refresh = async (): Promise<void> => {
		const failure = await onRefresh();
		if (!failure) return;
		pushError({
			title: "Couldn't check for new mail",
			detail: failure,
			onRetry: () => void refresh(),
		});
	};

	return (
		<FabricPullToRefresh
			onRefresh={() =>
				Promise.race([
					refresh(),
					new Promise((resolve) => setTimeout(resolve, LIST_WAITS_MS)),
				])
			}
		>
			{children}
		</FabricPullToRefresh>
	);
};
