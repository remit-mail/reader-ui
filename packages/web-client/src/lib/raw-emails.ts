import { useSyncExternalStore } from "react";

/**
 * The emails of the open conversation that show their source. The conversation
 * draws them, and Message details, which lies over it, switches them.
 */
let raw: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();

const change = (next: ReadonlySet<string>) => {
	raw = next;
	for (const listener of listeners) listener();
};

const subscribe = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

export const useRawEmails = (): ReadonlySet<string> =>
	useSyncExternalStore(subscribe, () => raw);

export const toggleRawEmail = (messageId: string): void => {
	const next = new Set(raw);
	if (!next.delete(messageId)) next.add(messageId);
	change(next);
};

export const showNoRawEmails = (): void => change(new Set());
