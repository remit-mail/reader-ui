import { useRouter } from "@tanstack/react-router";
import { useEffect, useId, useRef } from "react";
import { useBackCloses } from "./calendar";

/** The panels that fill a phone's screen, the one in front last. */
let panels: string[] = [];

/** Back belongs to that panel then, and not to the page under it. */
export const isPanelInFront = (): boolean => panels.length > 0;

/**
 * Back answered by a panel that fills a phone's screen like a page. The browser
 * has already stepped back when it asks, so the panel closes only once the
 * browser has returned to its page.
 *
 * On the first page of a tab the browser would leave the app without asking. So
 * there the page goes into the history below its panel, and Back goes to it.
 */
export function BackClosesPanel({ onClose }: { onClose: () => void }): null {
	const { history } = useRouter();
	const id = useId();
	const isAbovePage = useRef(false);
	const latestClose = useRef(onClose);
	latestClose.current = onClose;

	useEffect(() => {
		panels = [...panels, id];
		return () => {
			panels = panels.filter((panel) => panel !== id);
		};
	}, [id]);

	useBackCloses(true, () => {
		if (isAbovePage.current || panels.at(-1) !== id) return false;
		window.addEventListener("popstate", onClose, { once: true });
		return true;
	});

	useEffect(() => {
		if (history.canGoBack()) return;
		const { pathname, search, href, state } = history.location;
		history.replace(`${pathname}${search}`, state, { ignoreBlocker: true });
		history.flush();
		history.push(href, state, { ignoreBlocker: true });
		isAbovePage.current = true;
		// The address closes a panel it holds. Any other is closed here.
		const unsubscribe = history.subscribe(({ action }) => {
			if (action.type === "BACK" && !history.canGoBack()) latestClose.current();
		});
		return () => {
			unsubscribe();
			isAbovePage.current = false;
		};
	}, [history]);

	return null;
}
