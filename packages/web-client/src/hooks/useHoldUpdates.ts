import { useEffect } from "react";
import { registerUpdateBlocker } from "../lib/pwa-update";

/** Keeps this tab on its build while a surface holds writing or work a reload would lose. */
export const useHoldUpdates = (active = true): void => {
	useEffect(
		() => (active ? registerUpdateBlocker(() => true) : undefined),
		[active],
	);
};
