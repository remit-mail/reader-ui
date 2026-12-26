import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { NetworkError } from "../lib/network-error";

const isOnlineNow = () => onlineManager.isOnline();

export const useIsOnline = (): boolean =>
	useSyncExternalStore(onlineManager.subscribe, isOnlineNow, isOnlineNow);

/**
 * Nothing was read for one of these, because there is no connection. The query
 * asks by itself once there is one.
 *
 * React Query holds a request back until then and calls it neither loading nor
 * failed. With offline mail on it goes out, for the kept mail, and fails when
 * there is none.
 */
export const useNoConnection = (
	...queries: {
		data: unknown;
		isPlaceholderData: boolean;
		isPaused: boolean;
		error: unknown;
	}[]
): boolean => {
	const isOnline = useIsOnline();
	return queries.some(
		({ data, isPlaceholderData, isPaused, error }) =>
			(data === undefined || isPlaceholderData) &&
			(isPaused || (!isOnline && error instanceof NetworkError)),
	);
};
