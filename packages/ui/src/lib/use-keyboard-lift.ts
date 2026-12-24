import { useCallback } from "react";

/** Less than this is a browser's own bar that slid away, not a keyboard. */
const KEYBOARD_MIN_HEIGHT = 150;

/** How much of the page the phone's keyboard covers, or 0 while it is closed. */
export const keyboardHeight = ({ height, scale }: VisualViewport): number => {
	// Pinching to zoom makes the viewport smaller too.
	const covered = window.innerHeight - height * scale;
	return covered > KEYBOARD_MIN_HEIGHT ? covered : 0;
};

/** What scrolls the field that has the keyboard. */
const scrollerOf = (field: Element): HTMLElement | undefined => {
	for (let box = field.parentElement; box; box = box.parentElement)
		if (
			box.scrollHeight > box.clientHeight &&
			/auto|scroll/.test(getComputedStyle(box).overflowY)
		)
			return box;
};

/** The line somebody writes on, or the field. A text area doesn't tell its line. */
const writtenLine = (field: Element): DOMRect | undefined => {
	if (field.matches("input")) return field.getBoundingClientRect();
	const selection = window.getSelection();
	if (field.matches("textarea") || !selection?.focusNode) return;
	if (!field.contains(selection.focusNode)) return;
	const [caret] = selection.getRangeAt(0).getClientRects();
	if (caret) return caret;
	// An empty line has no caret to measure.
	const { focusNode } = selection;
	return focusNode instanceof Element
		? focusNode.getBoundingClientRect()
		: undefined;
};

/**
 * Keeps what stands at the foot of the screen in view. A phone's keyboard lies
 * over the page and doesn't shrink it, so the element grows by what the keyboard
 * covers of it. What somebody writes scrolls clear of it, now and as they go on.
 */
export const useKeyboardLift = () =>
	useCallback((element: HTMLElement | null) => {
		const viewport = window.visualViewport;
		if (!element || !viewport) return;
		const own = Number.parseFloat(getComputedStyle(element).paddingBottom);
		let scroller: HTMLElement | undefined;
		const lift = () => {
			const { height, offsetTop } = viewport;
			const hidden =
				element.getBoundingClientRect().bottom - (offsetTop + height);
			const covered = Math.min(hidden, keyboardHeight(viewport));
			element.style.paddingBottom = covered > 0 ? `${own + covered}px` : "";
			return covered > 0;
		};
		const clearOfIt = () => {
			if (scroller) scroller.style.scrollPaddingBottom = "";
			scroller = undefined;
			const field = document.activeElement;
			if (!lift() || !field) return;
			scroller = scrollerOf(field);
			if (!scroller) return;
			const { top } = element.getBoundingClientRect();
			const foot = scroller.getBoundingClientRect().bottom;
			scroller.style.scrollPaddingBottom = `${Math.max(0, foot - top)}px`;
			const line = writtenLine(field);
			if (line && line.bottom > top) scroller.scrollBy(0, line.bottom - top);
		};
		clearOfIt();
		viewport.addEventListener("resize", clearOfIt);
		// Someone who looks around on the page isn't pulled back to their line.
		viewport.addEventListener("scroll", lift);
		return () => {
			if (scroller) scroller.style.scrollPaddingBottom = "";
			viewport.removeEventListener("resize", clearOfIt);
			viewport.removeEventListener("scroll", lift);
		};
	}, []);
