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

/** Whether the buttons under this place stand at the foot of what scrolls. */
const isAtFoot = (place: HTMLElement): boolean => {
	let scroller = place.parentElement;
	while (scroller && getComputedStyle(scroller).overflowY === "visible")
		scroller = scroller.parentElement;
	const foot = place.parentElement?.getBoundingClientRect().bottom ?? 0;
	return !scroller || foot >= scroller.getBoundingClientRect().bottom - 1;
};

/**
 * Where the notice goes on a phone: in what lies on top, such as the open composer.
 * A screen reader hears nothing outside that. It is chosen before the notice shows,
 * because the notice itself moves the foot. There is no such place on a desktop.
 */
export const useFrontPlace = (hasNotice: boolean): HTMLElement | undefined => {
	const { places } = useContext(PlacesContext);
	return useMemo(
		() =>
			hasNotice
				? places
						.filter(
							(place) => !("onlyAtFoot" in place.dataset) || isAtFoot(place),
						)
						.at(-1)
				: undefined,
		[hasNotice, places],
	);
};

/** The place in the page itself, whatever lies over it. */
export const usePagePlace = (): HTMLElement | undefined =>
	useContext(PlacesContext).places[0];

/**
 * A sheet covers the page down to its foot, so a notice goes right above it, over
 * the dimmed page. The title row holds it.
 */
export const ABOVE_SHEET = "absolute inset-x-0 bottom-full";

/**
 * The room for a notice where one pane fills the screen. It stands between what
 * scrolls and the buttons at the foot, and takes its height from what scrolls. So
 * a notice covers nothing, and every row and button keeps its place. Whatever has
 * buttons at its foot holds one. A place that comes later in the page wins.
 */
export function NoticePlace({
	inScroller = false,
	onlyAtFoot = false,
	className,
}: {
	/** It comes last inside a scroller with Fabric's 1.5rem of padding, and stays in view. */
	inScroller?: boolean;
	/** The buttons under it can also stand halfway up the page. A notice then goes elsewhere, or it would push them down. */
	onlyAtFoot?: boolean;
	className?: string;
}) {
	const { add } = useContext(PlacesContext);
	const desktop = useMatchMedia(DESKTOP_MEDIA_QUERY);
	return desktop ? null : (
		<div
			ref={add}
			data-notice-place=""
			data-only-at-foot={onlyAtFoot ? "" : undefined}
			className={cn(
				"flex shrink-0 flex-col empty:hidden",
				inScroller && "sticky -bottom-6 z-10 -mx-6 mt-auto -mb-6",
				className,
			)}
		/>
	);
}
