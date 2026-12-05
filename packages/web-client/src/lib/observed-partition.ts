export const PARTITION_HEADER = "x-remit-partition";

let observed: string | undefined;
const listeners = new Set<() => void>();

/**
 * The partition the server named on this document's latest successful API
 * response or session read. Without the offline runtime it is the only
 * identity the client knows.
 */
export const observedPartition = (): string | undefined => observed;

export const observePartition = (key: string | null): void => {
	if (!key || key === observed) return;
	observed = key;
	for (const listener of listeners) listener();
};

export const subscribeObservedPartition = (
	listener: () => void,
): (() => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};
