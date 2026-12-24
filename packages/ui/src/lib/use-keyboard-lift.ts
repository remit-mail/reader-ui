import { useCallback } from "react";

/** Less than this is a browser's own bar that slid away, not a keyboard. */
const KEYBOARD_MIN_HEIGHT = 150;

/**
 * Keeps what stands at the foot of the screen in view. A phone's keyboard lies
 * over the page and doesn't shrink it, so the element grows by what the keyboard
 * covers of it.
 */
export const useKeyboardLift = () =>
	useCallback((element: HTMLElement | null) => {
		const viewport = window.visualViewport;
		if (!element || !viewport) return;
		const lift = () => {
			const { height, scale, offsetTop } = viewport;
			element.style.paddingBottom = "";
			// Pinching to zoom makes the viewport smaller too.
			if (window.innerHeight - height * scale < KEYBOARD_MIN_HEIGHT) return;
			const { bottom } = element.getBoundingClientRect();
			const covered = bottom - (offsetTop + height);
			if (covered <= 0) return;
			const own = Number.parseFloat(getComputedStyle(element).paddingBottom);
			element.style.paddingBottom = `${own + covered}px`;
		};
		lift();
		viewport.addEventListener("resize", lift);
		viewport.addEventListener("scroll", lift);
		return () => {
			viewport.removeEventListener("resize", lift);
			viewport.removeEventListener("scroll", lift);
		};
	}, []);
