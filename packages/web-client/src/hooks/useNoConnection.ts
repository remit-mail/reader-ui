import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { NetworkError } from "../lib/network-error";

export const useIsOnline = (): boolean =>
	useSyncExternalStore(onlineManager.subscribe, () => onlineManager.isOnline());

/**
 * Nothing was read, because there is no connection. The query asks by itself
 * once there is one.
 *
 * React Query holds a request back until then and calls it neither loading nor
 * failed. With offline mail on it goes out, for the kept mail, and fails when
 * there is none.
 */
export const useNoConnection = ({
	data,
	isPlaceholderData,
	isPaused,
	error,
}: {
	data: unknown;
	isPlaceholderData: boolean;
	isPaused: boolean;
	error: unknown;
}): boolean => {
	const isOnline = useIsOnline();
	return (
		(data === undefined || isPlaceholderData) &&
		(isPaused || (!isOnline && error instanceof NetworkError))
	);
};
