import { createContext } from "react";

/**
 * Where a select or suggestion list mounts. The default is the body. A sheet
 * that blocks everything outside itself provides its own element, because a list
 * on the body could not be tapped or take the focus.
 */
export const PopupContainer = createContext<HTMLElement | null | undefined>(
	undefined,
);
