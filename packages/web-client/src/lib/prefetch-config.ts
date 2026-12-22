import { configOperationsGetConfigOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { configOperationsGetConfig } from "@remit/api-http-client/sdk.gen.ts";
import type { QueryClient } from "@tanstack/react-query";

/**
 * Start the settings read a layout route opens on, without blocking its first
 * paint.
 *
 * The read takes no abort signal. With one, a layout that unmounts and mounts
 * again while the read is open, as StrictMode does, aborts it and starts a
 * second.
 */
export const prefetchConfig = (queryClient: QueryClient): void => {
	void queryClient.prefetchQuery({
		...configOperationsGetConfigOptions(),
		queryFn: async () => {
			const { data } = await configOperationsGetConfig({ throwOnError: true });
			return data;
		},
	});
};
