import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { isNetworkError, isServerError } from "./error-classifier";

const MAX_RETRIES = 3;

/**
 * The `retry` of a read whose old answer stays on the screen when a refresh
 * fails, so nothing there says that it did. A first load shows its error and a
 * retry button at once.
 */
export const retryRefresh =
	(queryClient: QueryClient, queryKey: QueryKey) =>
	(failures: number, error: unknown): boolean =>
		queryClient.getQueryData(queryKey) !== undefined &&
		failures < MAX_RETRIES &&
		(isServerError(error) || isNetworkError(error));
