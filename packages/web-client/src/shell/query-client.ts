import { QueryClient } from "@tanstack/react-query";
import { READING_OPERATIONS } from "../lib/offline-store";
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
		// The sidebar never goes stale by age, so `true` would keep its offline copy.
		queryClient.setQueryDefaults(sidebarOptions().queryKey, {
			refetchOnReconnect: "always",
		});
	}
	return queryClient;
};
