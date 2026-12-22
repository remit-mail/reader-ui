import type { MouseEvent } from "react";

/** A click the page handles itself; any other follows the link natively. */
export const isPlainClick = (click: MouseEvent): boolean =>
	click.button === 0 &&
	!click.metaKey &&
	!click.ctrlKey &&
	!click.shiftKey &&
	!click.altKey;
