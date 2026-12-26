import { MutationObserver, type QueryClient } from "@tanstack/react-query";

/**
 * Loads what an action waits for, or gives nothing when the same wait is on already:
 * a second press would act on mail that the first is about to take.
 *
 * It is a mutation, so a screen can show that it waits, and the app doesn't load a
 * new version meanwhile.
 */
export const waitOnce = async <T>(
	queryClient: QueryClient,
	mutationKey: readonly unknown[],
	load: () => Promise<T>,
	variables?: unknown,
): Promise<{ loaded: T } | undefined> => {
	if (queryClient.isMutating({ mutationKey }) > 0) return undefined;
	const wait = new MutationObserver(queryClient, {
		mutationKey,
		mutationFn: (_variables: unknown) => load(),
		networkMode: "always",
		gcTime: 0,
	});
	try {
		return { loaded: await wait.mutate(variables) };
	} finally {
		// A mutation that is still observed is kept for good, with what it loaded.
		wait.reset();
	}
};
