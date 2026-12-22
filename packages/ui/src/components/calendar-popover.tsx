import {
	type KeyboardEvent,
	type PointerEvent,
	type ReactNode,
	type Ref,
	useLayoutEffect,
	useState,
} from "react";
import { cn } from "../lib/cn.js";
import { Popover, PopoverContent } from "./ui/popover.js";

export interface CalendarPopoverProps {
	/**
	 * What the popover sits beside, or a selector for it; without one it sits in
	 * the top right corner.
	 */
	anchor: HTMLElement | string | null;
	/** Changes whenever the anchor is drawn anew, so the popover finds it again. */
	anchorKey: string;
	labelledBy: string;
	children: ReactNode;
	/** A header drag moves the popover and leaves the anchor alone. */
	header?: (dragHandle: {
		onPointerDown: (event: PointerEvent<HTMLElement>) => void;
	}) => ReactNode;
	/** Tab wraps inside the popover, which traps nothing else. */
	wrapTab?: boolean;
	panelRef?: Ref<HTMLDivElement>;
	className?: string;
}

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const CORNER = {
	getBoundingClientRect: () =>
		DOMRect.fromRect({ x: window.innerWidth - 16, y: 56 }),
};

/**
 * A floating card beside a range or an event on the calendar grid: a
 * non-modal `dialog`, placed on the side with room. The calendar decides when
 * it closes and where the focus goes.
 */
export function CalendarPopover({
	anchor,
	anchorKey,
	labelledBy,
	children,
	header,
	wrapTab = false,
	panelRef,
	className,
}: CalendarPopoverProps) {
	const [beside, setBeside] = useState<HTMLElement | null>(null);
	const [offset, setOffset] = useState({ key: anchorKey, x: 0, y: 0 });
	const shift = offset.key === anchorKey ? offset : { x: 0, y: 0 };

	// biome-ignore lint/correctness/useExhaustiveDependencies: a new key means the anchor may be another element.
	useLayoutEffect(() => {
		const found =
			typeof anchor === "string"
				? document.querySelector<HTMLElement>(anchor)
				: anchor;
		// Beside a range out of view, the popover would hang off the screen.
		found?.scrollIntoView({ block: "nearest" });
		setBeside(found);
	}, [anchor, anchorKey]);

	const startDrag = (event: PointerEvent<HTMLElement>) => {
		if (event.button !== 0) return;
		if (
			event.target instanceof Element &&
			event.target.closest("button, input, select, a")
		)
			return;
		event.preventDefault();
		const from = { x: event.clientX - shift.x, y: event.clientY - shift.y };
		const move = (moved: globalThis.PointerEvent) =>
			setOffset({
				key: anchorKey,
				x: moved.clientX - from.x,
				y: moved.clientY - from.y,
			});
		const stop = () => {
			window.removeEventListener("pointermove", move);
			window.removeEventListener("pointerup", stop);
		};
		window.addEventListener("pointermove", move);
		window.addEventListener("pointerup", stop);
	};

	const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
		if (!wrapTab || event.key !== "Tab") return;
		const items = Array.from(
			event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE),
		);
		if (items.length === 0) return;
		const first = items[0];
		const last = items[items.length - 1];
		if (event.shiftKey && document.activeElement === first) {
			event.preventDefault();
			last.focus();
		} else if (!event.shiftKey && document.activeElement === last) {
			event.preventDefault();
			first.focus();
		}
	};

	return (
		<Popover
			open
			onOpenChange={(_, details) => {
				details.cancel();
				details.allowPropagation();
			}}
		>
			<PopoverContent
				ref={panelRef}
				anchor={beside ?? CORNER}
				side={beside ? "right" : "bottom"}
				align={beside ? "start" : "end"}
				sideOffset={8}
				initialFocus={false}
				finalFocus={false}
				aria-labelledby={labelledBy}
				data-calendar-popover=""
				onKeyDown={onKeyDown}
				className={cn(
					"max-h-(--available-height) w-[26rem] max-w-[calc(100vw-1rem)] gap-0 overflow-y-auto p-0",
					className,
				)}
				style={{ translate: `${shift.x}px ${shift.y}px` }}
			>
				{header?.({ onPointerDown: startDrag })}
				{children}
			</PopoverContent>
		</Popover>
	);
}
