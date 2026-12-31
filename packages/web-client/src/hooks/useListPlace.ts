import type { VirtualItem, Virtualizer } from "@tanstack/react-virtual";
import {
	createContext,
	type RefObject,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
} from "react";
import { useBrowsedList, useOpensDetail } from "../routing";

interface RowBox {
	/** The message of the row. */
	id: string;
	/** How far below the start of the list it begins. */
	start: number;
	size: number;
}

/** Where a list was when an email took its place on the screen. */
export interface ListPlace {
	/** Which list, and which search in it. */
	of: string;
	scrollTop: number;
	/** The rows that were in view. */
	rows: RowBox[];
	/** The rows are of the search screen, and count from the top of the screen. */
	onSearchScreen?: boolean;
	/** The heights a virtual list had measured. */
	sizes?: VirtualItem[];
}

/**
 * What a phone's lists remember of where they were, and only while the tab is
 * open. `MailShell` provides it where one pane swaps between the list and an
 * email. Beside an open email the list stays, and has nothing to remember.
 */
export const ListPlaceContext = createContext<
	RefObject<ListPlace | undefined> | undefined
>(undefined);

/** A virtual list, which also answers for the rows it has not drawn. */
interface VirtualRows {
	/** Its keys are the ids. */
	virtualizer: Virtualizer<HTMLDivElement, Element>;
	ids: string[];
}

const virtualRows = ({ virtualizer, ids }: VirtualRows): RowBox[] => {
	// Reading the size counts in the rows that were measured just now.
	virtualizer.getTotalSize();
	return ids.map((id, index) => {
		const { start, size } = virtualizer.measurementsCache[index];
		return { id, start, size };
	});
};

interface ListPlaceOptions {
	/** The element that scrolls. Its rows carry `data-message-id`. */
	scroller: RefObject<HTMLElement | null>;
	/** The search the rows answer. */
	search: string;
	/** The email that was read last, which a swipe can have moved away from. */
	returnTo?: RefObject<string | undefined>;
	virtual?: VirtualRows;
}

const useListName = (search: string): string => {
	const browsed = useBrowsedList();
	return JSON.stringify([browsed, search]);
};

const drawnRows = (list: HTMLElement): RowBox[] => {
	const from = list.getBoundingClientRect().top - list.scrollTop;
	return [...list.querySelectorAll<HTMLElement>("[data-message-id]")].map(
		(row) => {
			const { top, height } = row.getBoundingClientRect();
			return {
				id: row.dataset.messageId ?? "",
				start: top - from,
				size: height,
			};
		},
	);
};

/**
 * Where to scroll to, so that the rows that are still there stand where they
 * stood. Mail can come and go while an email is open, and that moves them all. A
 * draft that was changed goes to the top alone, so the row that moved the least
 * counts. At its top a list stays at its top, where new mail shows.
 */
const scrollTopFor = (
	{ scrollTop, rows, onSearchScreen }: ListPlace,
	list: HTMLElement,
	now: RowBox[],
): number => {
	if (scrollTop === 0 && !onSearchScreen) return 0;
	const starts = new Map(now.map(({ id, start }) => [id, start]));
	const moves = rows
		.filter(({ id }) => starts.has(id))
		.map(({ id, start }) => (starts.get(id) ?? 0) - start);
	const moved = moves.reduce(
		(least, move) => (Math.abs(move) < Math.abs(least) ? move : least),
		moves[0] ?? 0,
	);
	const above = onSearchScreen ? list.getBoundingClientRect().top : 0;
	return scrollTop + moved + above;
};

/** Puts a phone's list back where it was before an email took its place. */
export function useListPlace({
	scroller,
	search,
	returnTo,
	virtual,
}: ListPlaceOptions): void {
	const place = useContext(ListPlaceContext);
	const of = useListName(search);
	const boxes = (list: HTMLElement) =>
		virtual ? virtualRows(virtual) : drawnRows(list);

	// The bar at the foot goes before the list does. A list at its end then scrolls
	// up, so this is read before that change reaches the screen.
	const isCovered = useOpensDetail();
	const leftAt = useMemo(
		() => (isCovered ? scroller.current?.scrollTop : undefined),
		[isCovered, scroller],
	);

	const keep = () => {
		const list = scroller.current;
		if (!place || !list) return;
		// The list only came by, on the way from the search screen to an email.
		if (isCovered && leftAt === undefined) return;
		const scrollTop = leftAt ?? list.scrollTop;
		const end = scrollTop + list.clientHeight;
		place.current = {
			of,
			scrollTop,
			rows: boxes(list).filter(
				({ start, size }) => start + size > scrollTop && start < end,
			),
			sizes: virtual?.virtualizer.takeSnapshot(),
		};
	};
	const keepNow = useRef(keep);
	keepNow.current = keep;

	const restoredTo = useRef<number>(undefined);
	const isRestored = useRef(false);
	useLayoutEffect(
		() => () => {
			keepNow.current();
			restoredTo.current = undefined;
			isRestored.current = false;
		},
		[],
	);

	const settle = (isSettled: boolean) => {
		isRestored.current = isSettled;
		// Until then the list goes to its place from here only. On an iPhone the
		// virtualizer's own step for a measured row comes later, on top of this.
		if (virtual)
			virtual.virtualizer.shouldAdjustScrollPositionOnItemSizeChange = isSettled
				? undefined
				: () => false;
	};

	// Once, because from then on the list is where its reader scrolls it. Only a
	// virtual list looks again, until the rows that were in view are measured.
	useLayoutEffect(() => {
		if (isRestored.current) return;
		const kept = place?.current;
		if (kept?.of !== of) {
			settle(true);
			return;
		}
		const list = scroller.current;
		if (!list) return;
		const target = scrollTopFor(kept, list, boxes(list));
		const isThere = target === restoredTo.current;
		settle(
			!virtual ||
				(isThere &&
					kept.rows.every(
						({ id }) =>
							virtual.virtualizer.itemSizeCache.has(id) ||
							!virtual.ids.includes(id),
					)),
		);
		if (isThere) return;
		restoredTo.current = target;
		list.scrollTop = target;
	});

	// Without a place, or after a swipe to an email further on, the list shows the
	// email that was read last.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only coming back does this
	useEffect(() => {
		const id = returnTo?.current;
		const list = scroller.current;
		if (!id) return;
		returnTo.current = undefined;
		if (!list) return;
		if (restoredTo.current !== undefined) {
			const row = boxes(list).find((box) => box.id === id);
			const underBar =
				Number.parseFloat(getComputedStyle(list).scrollPaddingBottom) || 0;
			const end = list.scrollTop + list.clientHeight - underBar;
			if (row && row.start + row.size > list.scrollTop && row.start < end)
				return;
		}
		settle(true);
		if (virtual) {
			const index = virtual.ids.indexOf(id);
			if (index >= 0)
				virtual.virtualizer.scrollToIndex(index, { align: "center" });
			return;
		}
		list
			.querySelector(`[data-message-id="${id}"]`)
			?.scrollIntoView({ block: "center" });
	}, []);
}

/**
 * For the search screen, which makes way for the list as a result opens. The list
 * then has that result at the same height.
 */
export function useKeepResultPlace(search: string): (id: string) => void {
	const place = useContext(ListPlaceContext);
	const of = useListName(search);
	return (id) => {
		const row = document.querySelector(`[data-result-id="${id}"]`);
		if (!place || !row) return;
		const { top, height } = row.getBoundingClientRect();
		place.current = {
			of,
			scrollTop: 0,
			rows: [{ id, start: top, size: height }],
			onSearchScreen: true,
		};
	};
}
