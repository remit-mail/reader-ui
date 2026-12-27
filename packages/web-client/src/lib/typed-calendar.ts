/**
 * What was typed in the form that adds a calendar, until that calendar was
 * added. The form can be closed and opened again meanwhile, and Settings shows
 * the same one. The address is the password to a calendar, so this is held in
 * the memory of this tab and nowhere else.
 */
import { useSyncExternalStore } from "react";
import { registerUpdateBlocker } from "./pwa-update";

export interface TypedCalendar {
	displayName: string;
	url: string;
}

const NOTHING: TypedCalendar = { displayName: "", url: "" };
let typed = NOTHING;
const listeners = new Set<() => void>();
registerUpdateBlocker(() => typed.displayName !== "" || typed.url !== "");

export const typeCalendar = (change: Partial<TypedCalendar>): void => {
	typed = { ...typed, ...change };
	for (const listener of listeners) listener();
};

export const clearTypedCalendar = (): void => typeCalendar(NOTHING);

const listen = (listener: () => void) => {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
};

export const useTypedCalendar = (): TypedCalendar =>
	useSyncExternalStore(listen, () => typed);
