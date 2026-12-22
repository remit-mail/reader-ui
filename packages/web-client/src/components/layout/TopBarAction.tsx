import { createContext, type ReactNode, useContext } from "react";
import { createPortal } from "react-dom";

/** The place in the desktop top bar for the open page's own primary button. */
export const TopBarActionSlot = createContext<HTMLElement | null>(null);

/**
 * Puts a page's button in the top bar, which the layout above the page draws.
 * The page keeps the button's state and focus.
 */
export function TopBarAction({ children }: { children: ReactNode }) {
	const slot = useContext(TopBarActionSlot);
	return slot && createPortal(children, slot);
}
