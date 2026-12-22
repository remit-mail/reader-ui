import { QueryClient } from "@tanstack/react-query";
import { isNetworkError, isServerError } from "../lib/error-classifier";
import { READING_OPERATIONS } from "../lib/offline-store";
import { sidebarOptions } from "../lib/sidebar";

const MAX_SIDEBAR_RETRIES = 3;

export const createShellQueryClient = (offline: boolean): QueryClient => {
	const queryClient = new QueryClient({
		defaultOptions: {
			mutations: {
				networkMode: offline ? "always" : "online",
				retry: false,
			},
			queries: {
				staleTime: 30_000,
				retry: false,
				refetchOnWindowFocus: false,
			},
		},
	});
	// "always" turns off the reconnect refetch, so an open thread would keep its offline copy.
	if (offline) {
		for (const _id of READING_OPERATIONS)
			queryClient.setQueryDefaults([{ _id }], {
				networkMode: "always",
				refetchOnReconnect: true,
			});
	}
	const { queryKey } = sidebarOptions();
	queryClient.setQueryDefaults(queryKey, {
		// Nothing else repeats a refresh that failed, and the rows on screen hide it.
		// A first load shows its error and a retry button at once.
		retry: (failures, error) =>
			queryClient.getQueryData(queryKey) !== undefined &&
			failures < MAX_SIDEBAR_RETRIES &&
			(isServerError(error) || isNetworkError(error)),
		// The sidebar never goes stale by age, so `true` would keep its offline copy.
		...(offline && { refetchOnReconnect: "always" }),
	});
	return queryClient;
};
