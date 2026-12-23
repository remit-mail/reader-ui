import type { PrimaryAction } from "@remit/ui";
import { createContext, useContext, useEffect } from "react";

/** How a page hands the layout above it its primary action. */
export const SetPageAction = createContext<
	(action: PrimaryAction | undefined) => void
>(() => undefined);

/**
 * Names the open page's primary action, which the layout draws in the top bar
 * on desktop and in the tab bar elsewhere. Pass a stable object, or undefined
 * while the page has none.
 */
export function usePageAction(action: PrimaryAction | undefined) {
	const setAction = useContext(SetPageAction);
	useEffect(() => {
		setAction(action);
		return () => setAction(undefined);
	}, [action, setAction]);
}
