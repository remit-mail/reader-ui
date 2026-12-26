import type { PrimaryAction } from "@remit/ui";
import { createContext, useContext, useEffect } from "react";

export interface PageAction extends PrimaryAction {
	/** Answers a press on the open app's own tab, which else goes to its start. */
	onReselect?: () => void;
}

/** How a page hands the layout above it its primary action. */
export const SetPageAction = createContext<
	(action: PageAction | undefined) => void
>(() => undefined);

/**
 * Names the open page's primary action, which the layout draws in the top bar
 * on desktop and in the tab bar elsewhere. Pass a stable object.
 */
export function usePageAction(action: PageAction) {
	const setAction = useContext(SetPageAction);
	useEffect(() => {
		setAction(action);
		return () => setAction(undefined);
	}, [action, setAction]);
}
