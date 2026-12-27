import { QueryClient } from "@tanstack/react-query";
import { outboxListOptions } from "../hooks/useOutboxList";
import { READING_OPERATIONS } from "../lib/offline-store";
import { retryRefresh } from "../lib/retry-refresh";
import { sidebarOptions } from "../lib/sidebar";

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
		retry: retryRefresh(queryClient, queryKey),
		// The sidebar never goes stale by age, so `true` would keep its offline copy.
		...(offline && { refetchOnReconnect: "always" }),
	});
	// It says which mails weren't sent, and a read that failed says nothing.
	queryClient.setQueryDefaults(outboxListOptions().queryKey, {
		retry: retryRefresh(queryClient, outboxListOptions().queryKey),
	});
	return queryClient;
};
