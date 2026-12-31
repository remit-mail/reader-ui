import { configOperationsGetConfigQueryKey } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { configOperationsGetConfig } from "@remit/api-http-client/sdk.gen.ts";
import { onlineManager, queryOptions } from "@tanstack/react-query";
import { NetworkError } from "./network-error";

/**
 * The settings read the mail and calendar layouts open on, in their loaders and
 * in their components.
 *
 * It never goes stale by age: the mutations that change an account invalidate
 * it. It takes no abort signal, because a layout that unmounts and mounts again
 * while the read is open, as StrictMode does, would abort it and start a second.
 * `sessionFetch` still ends it at sign-out.
 */
export const configOptions = () =>
	queryOptions({
		queryKey: configOperationsGetConfigQueryKey(),
		queryFn: async () => {
			const { data } = await configOperationsGetConfig({ throwOnError: true });
			return data;
		},
		staleTime: Infinity,
		// The connection went during the read: it waits for the next one, as a read
		// that starts without a connection does.
		retry: (failures, error) =>
			failures < 10 &&
			error instanceof NetworkError &&
			!onlineManager.isOnline(),
		retryDelay: 0,
	});
