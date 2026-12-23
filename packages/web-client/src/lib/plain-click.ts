import type { MouseEvent } from "react";

/** A click that follows a link here, and not into a new tab or window. */
export const isPlainClick = (event: MouseEvent): boolean =>
	!(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
