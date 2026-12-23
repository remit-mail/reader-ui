import { useDrag } from "@use-gesture/react";
import {
	type HTMLAttributes,
	type PointerEvent,
	useEffect,
	useRef,
} from "react";
import { mergeProps } from "./merge-props.js";

/**
 * Suppression lives on the document, not on the row.
 *
 * There is one pointer, and the element under it does not survive the press: a
 * long press on a mailbox row enters selection mode, and what that changes on the
 * screen can replace the row *while the finger is still down*. A handler on the
 * row is torn down with it, and Android Chrome then raises its link menu over the
 * selection the press just made. A capture-phase listener on
 * the document sees the menu whichever node ends up under the finger.
 *
 * Set while a touch or pen press is down. A press that never delivers its
 * `pointerup` — the browser took the gesture, the tab went to the background —
 * would leave suppression armed forever, so arming is bounded by this timer as
 * well as by the release.
 */
let armedTimer: ReturnType<typeof setTimeout> | undefined;

/** Longer than any press a human holds before the browser ends the gesture. */
const MAX_ARMED_MS = 5_000;

/**
 * One press raises at most one menu, so suppression is spent on use. The
 * release disarms too, which is what keeps a keyboard-invoked menu
 * (Context-Menu key / Shift+F10) raised later from inheriting a press that is
 * long over. Deliberately keyed to `pointerup` and not to `pointercancel`: on
 * Android the browser can cancel the
 * pointer before the `contextmenu` it raised arrives, which would race the
 * suppression away.
 */
function suppressContextMenu(event: Event): void {
	event.preventDefault();
	disarm();
}

function disarm(): void {
	if (armedTimer === undefined) return;
	clearTimeout(armedTimer);
	armedTimer = undefined;
	document.removeEventListener("contextmenu", suppressContextMenu, true);
	document.removeEventListener("pointerup", disarm, true);
}

function arm(): void {
	if (armedTimer === undefined) {
		document.addEventListener("contextmenu", suppressContextMenu, true);
		document.addEventListener("pointerup", disarm, true);
	} else {
		clearTimeout(armedTimer);
	}
	armedTimer = setTimeout(disarm, MAX_ARMED_MS);
}

let clickTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Whose click is swallowed: the finger's or the mouse's. The other one may be busy
 * at the same time. Not every browser gives a click a pointer type.
 */
let clickBy: string;
const isOther = (event: Event): boolean =>
	((event as globalThis.PointerEvent).pointerType ?? clickBy) !== clickBy;

function swallowClick(event: Event): void {
	if (isOther(event)) return;
	event.preventDefault();
	event.stopPropagation();
	releaseClick();
}

function releaseClick(): void {
	if (clickTimer === undefined) return;
	clearTimeout(clickTimer);
	clickTimer = undefined;
	document.removeEventListener("click", swallowClick, true);
	document.removeEventListener("pointerdown", nextPress, true);
}

function nextPress(event: Event): void {
	if (!isOther(event)) releaseClick();
}

function swallowReleaseClick(pointerType: string): void {
	releaseClick();
	clickBy = pointerType;
	document.addEventListener("click", swallowClick, true);
	document.addEventListener("pointerdown", nextPress, true);
	clickTimer = setTimeout(releaseClick, MAX_ARMED_MS);
}

export const LONG_PRESS_DELAY_MS = 500;

/** A finger that holds still drifts more than 10px, and less than a swipe goes. */
export const LONG_PRESS_DRIFT_PX = 36;

/**
 * A swipe can start slower than that. So the press starts over each time the
 * finger gets this much further from where it began. A hand that shakes doesn't
 * get further.
 */
const REST_PX = 10;

export interface UseLongPressOptions {
	onLongPress: () => void;
	isDisabled?: boolean;
	delayMs?: number;
	accessibilityDescription?: string;
}

export interface UseLongPressResult {
	longPressProps: HTMLAttributes<HTMLElement>;
}

const touchMenuSuppressionProps = {
	onPointerDown: (event: PointerEvent) => {
		if (event.pointerType !== "touch" && event.pointerType !== "pen") return;
		arm();
	},
};

export function useLongPress({
	onLongPress,
	isDisabled,
	delayMs = LONG_PRESS_DELAY_MS,
	accessibilityDescription,
}: UseLongPressOptions): UseLongPressResult {
	const press = useRef<ReturnType<typeof setTimeout>>(undefined);
	const end = () => {
		clearTimeout(press.current);
		press.current = undefined;
	};
	useEffect(() => () => clearTimeout(press.current), []);

	const bind = useDrag(
		({ event, intentional, xy: [x, y], initial: [x0, y0], memo: reached }) => {
			const moved = event.type === "pointermove";
			const distance = Math.hypot(x - x0, y - y0);
			if (moved) {
				if (press.current === undefined) return;
				if (!intentional && distance <= reached + REST_PX) return;
			}
			end();
			// `intentional` says that the finger went past the drift. Not `down`: that
			// stays true while a second finger is on the row.
			if (intentional || !(moved || event.type === "pointerdown")) return;
			const { pointerType } = event as globalThis.PointerEvent;
			press.current = setTimeout(() => {
				end();
				swallowReleaseClick(pointerType);
				onLongPress();
			}, delayMs);
			return distance;
		},
		{
			threshold: LONG_PRESS_DRIFT_PX,
			triggerAllEvents: true,
			pointer: { keys: false },
			enabled: !isDisabled,
		},
	);

	return {
		longPressProps: mergeProps(bind(), touchMenuSuppressionProps, {
			"aria-description": accessibilityDescription,
		}),
	};
}
