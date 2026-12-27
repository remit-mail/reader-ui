import { PullToRefresh as FabricPullToRefresh } from "@remit/ui";
import { type ReactNode, useRef } from "react";
import { useErrorBanners } from "../ui/error-banner-context";

/** A round over every account can take minutes, and the list hangs lower meanwhile. */
const LIST_WAITS_MS = 3000;

interface PullToRefreshProps {
	/** `refresh` of `useRefreshControl`. */
	onRefresh: () => Promise<string | undefined>;
	children: ReactNode;
}

/** A pull asks for new mail; while one runs, another pull starts none. */
export const PullToRefresh = ({ onRefresh, children }: PullToRefreshProps) => {
	const { pushError } = useErrorBanners();
	const running = useRef<Promise<void>>(undefined);

	const refresh = (): Promise<void> => {
		running.current ??= onRefresh().then((failure) => {
			running.current = undefined;
			if (!failure) return;
			pushError({
				title: "Couldn't check for new mail",
				detail: failure,
				onRetry: () => void refresh(),
			});
		});
		return running.current;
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
