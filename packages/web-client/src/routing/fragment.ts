import {
	type RouterHistory,
	useLocation,
	useNavigate,
} from "@tanstack/react-router";
import { useCallback } from "react";
import { z } from "zod";

/**
 * The fragment carries which panel is open and nothing else — no identity, no
 * payload, no selection. A panel qualifies only when its own copy is
 * independent of in-memory data, so a cold load of the URL reproduces it
 * exactly.
 */
const panelFragmentSchema = z.enum(["intelligence", "nav", "shortcuts"]);

export type PanelFragment = z.infer<typeof panelFragmentSchema>;

/**
 * The panel the address asks for. Every panel covers the view, so there is one
 * at a time. A hand-edited or stale URL is a normal thing to receive, so a name
 * this app does not know opens nothing.
 */
export const parseOpenPanel = (hash: string): PanelFragment | undefined =>
	panelFragmentSchema.safeParse(hash).data;

export function useOpenPanel(): PanelFragment | undefined {
	return useLocation({ select: (location) => parseOpenPanel(location.hash) });
}

/**
 * Opens a panel in place of the one that is up, or closes it.
 *
 * `replace`, because a panel is chrome over the current view rather than a place
 * to go: Back belongs to the message the reader came from. The fragment names a
 * panel and never an element, so it is not an anchor to scroll to either.
 */
export function useSetOpenPanel(): (panel: PanelFragment | undefined) => void {
	const navigate = useNavigate();
	return useCallback(
		(panel: PanelFragment | undefined) => {
			navigate({
				search: true,
				hash: panel,
				replace: true,
				hashScrollIntoView: false,
			});
		},
		[navigate],
	);
}

/**
 * Makes leaving a page close the panel over it, so Back shows the page without
 * the panel. It sits on the history, where every link and every `navigate` ends
 * up, and a Ctrl-click, which leaves nothing, never does.
 */
export function withoutPanelsBehind(history: RouterHistory): RouterHistory {
	const { push, replace } = history;
	history.push = (path, state, options) => {
		const { pathname, search, hash, state: leftState } = history.location;
		if (!parseOpenPanel(hash.slice(1))) return push(path, state, options);

		const left = pathname + search;
		if (path === left) return replace(path, state, options);
		replace(left, leftState, { ignoreBlocker: true });
		// The browser history writes once per tick, and would fold the two into one.
		history.flush();
		push(path, state, options);
	};
	return history;
}
