import { useEffect, useRef } from "react";

/** A ref, because a popover adds its card to the page after the effects have run. */
export const focusOnMount = (element: HTMLElement | null) => element?.focus();

/** Puts the focus back on the block of an event or a task when its card closes. */
export function useFocusBack(block: HTMLElement | null) {
	const latest = useRef(block);
	latest.current = block;
	useEffect(() => () => latest.current?.focus(), []);
}
