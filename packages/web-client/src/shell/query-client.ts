import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { escalate } from "../lib/escalate";
import { NetworkError } from "../lib/network-error";
import { getOfflineRuntime } from "../lib/offline-runtime";
import { READING_OPERATIONS } from "../lib/offline-store";

// Authentication refusals go to the session notice; request owners show other errors inline.
export const createShellQueryClient = (offline: boolean): QueryClient => {
	const queryClient = new QueryClient({
		queryCache: new QueryCache({ onError: escalate }),
		mutationCache: new MutationCache({
			onError: escalate,
			onMutate: async () => {
				const runtime = getOfflineRuntime();
				if (runtime)
					await runtime.authorizeNetwork("write").catch((error: unknown) => {
						throw new NetworkError(error);
					});
			},
		}),
		defaultOptions: {
			mutations: {
				networkMode: offline ? "always" : "online",
				retry: false,
			},
			queries: {
				staleTime: 30_000,
				gcTime: offline ? Infinity : 5 * 60_000,
				retry: 1,
			},
		},
	});
	// "always" turns off the reconnect refetch, so an open thread would keep its offline copy.
	if (offline)
		for (const _id of READING_OPERATIONS)
			queryClient.setQueryDefaults([{ _id }], {
				networkMode: "always",
				refetchOnReconnect: true,
			});
	return queryClient;
};
