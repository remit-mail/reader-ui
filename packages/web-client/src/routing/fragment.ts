import { useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback } from "react";
import { z } from "zod";

/**
 * The fragment carries which panel is open and nothing else — no identity, no
 * payload, no selection. A panel qualifies only when its own copy is
 * independent of in-memory data, so a cold load of the URL reproduces it
 * exactly.
 */
const panelFragmentSchema = z.enum([
	"intelligence",
	"nav",
	"shortcuts",
	"add-calendar",
]);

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
export function useSetOpenPanel(): (
	panel: PanelFragment | undefined,
	options?: { ignoreBlocker: boolean },
) => void {
	const navigate = useNavigate();
	return useCallback(
		(panel, options) => {
			navigate({
				...options,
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
 * Closes the panel for a link in it to follow, so Back shows the page without the
 * panel. The history folds the writes of one tick into one entry, so the page
 * being left is written before the link adds its own. A blocker would delay that
 * write past the link's, and has no say here: the page itself is not left. A
 * Ctrl-click leaves nothing, and must not call this.
 */
export function useLeavePanel(): () => void {
	const { history } = useRouter();
	const setOpenPanel = useSetOpenPanel();
	return useCallback(() => {
		setOpenPanel(undefined, { ignoreBlocker: true });
		history.flush();
	}, [history, setOpenPanel]);
}
