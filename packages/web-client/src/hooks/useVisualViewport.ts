import { keyboardHeight } from "@remit/ui";
import { useEffect, useState } from "react";

interface VisualViewportState {
	/** Current visual viewport height in pixels. */
	viewportHeight: number;
	/** True when the viewport has shrunk significantly (e.g. software keyboard open). */
	isKeyboardOpen: boolean;
}

/**
 * Tracks `window.visualViewport` resize events and reports whether the
 * software keyboard is likely open. SSR-safe — returns safe defaults
 * when `window` or `visualViewport` are unavailable.
 */
export const useVisualViewport = (): VisualViewportState => {
	const [state, setState] = useState<VisualViewportState>(() => {
		if (typeof window === "undefined" || !window.visualViewport) {
			return { viewportHeight: 0, isKeyboardOpen: false };
		}
		return {
			viewportHeight: window.visualViewport.height,
			isKeyboardOpen: keyboardHeight(window.visualViewport) > 0,
		};
	});

	useEffect(() => {
		if (typeof window === "undefined" || !window.visualViewport) return;

		const vv = window.visualViewport;

		const update = () => {
			setState({
				viewportHeight: vv.height,
				isKeyboardOpen: keyboardHeight(vv) > 0,
			});
		};

		// Sync on mount
		update();

		vv.addEventListener("resize", update);
		return () => vv.removeEventListener("resize", update);
	}, []);

	return state;
};
