import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useMemo,
	useState,
} from "react";
import { cn } from "../lib/cn.js";
import { DESKTOP_MEDIA_QUERY } from "../lib/layout-breakpoints.js";
import { useMatchMedia } from "../lib/use-match-media.js";

interface Places {
	/** In the order of the document, so what lies on top comes last. */
	places: readonly HTMLElement[];
	add: (place: HTMLElement | null) => (() => void) | undefined;
}

const PlacesContext = createContext<Places>({
	places: [],
	add: () => undefined,
});

const inDocumentOrder = (one: HTMLElement, other: HTMLElement): number =>
	one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING
		? -1
		: 1;

/** Knows every `NoticePlace` on the screen. */
export function NoticePlaces({ children }: { children: ReactNode }) {
	const [places, setPlaces] = useState<readonly HTMLElement[]>([]);
	const add = useCallback((place: HTMLElement | null) => {
		if (!place) return;
		setPlaces((current) => [...current, place].sort(inDocumentOrder));
		return () => setPlaces((current) => current.filter((it) => it !== place));
	}, []);
	const value = useMemo(() => ({ places, add }), [places, add]);
	return (
		<PlacesContext.Provider value={value}>{children}</PlacesContext.Provider>
	);
}

/**
 * Where a notice goes on a phone. `front` is in what lies on top, such as the
 * open composer, and a screen reader hears nothing outside that. `page` is in
 * the page itself. There is none on a desktop.
 */
export const useNoticePlaces = (): {
	front: HTMLElement | undefined;
	page: HTMLElement | undefined;
} => {
	const { places } = useContext(PlacesContext);
	return { front: places.at(-1), page: places[0] };
};

/**
 * A sheet covers the page down to its foot, so a notice goes right above it, over
 * the dimmed page. The title row holds it.
 */
export const ABOVE_SHEET = "absolute inset-x-0 bottom-full";

/**
 * The room for a notice where one pane fills the screen. It stands between what
 * scrolls and the buttons at the foot, and takes its height from what scrolls. So
 * a notice covers nothing, and every row and button keeps its place. Whatever has
 * buttons at its foot holds one.
 */
export function NoticePlace({
	inScroller = false,
	className,
}: {
	/** It comes last inside a scroller with Fabric's 1.5rem of padding, and stays in view. */
	inScroller?: boolean;
	className?: string;
}) {
	const { add } = useContext(PlacesContext);
	const desktop = useMatchMedia(DESKTOP_MEDIA_QUERY);
	return desktop ? null : (
		<div
			ref={add}
			data-notice-place=""
			className={cn(
				"flex shrink-0 flex-col empty:hidden",
				inScroller && "sticky -bottom-6 z-10 -mx-6 mt-auto -mb-6",
				className,
			)}
		/>
	);
}
