/** The box that scrolls `element`, and has something to scroll. */
export const scrollerOf = (element: HTMLElement): HTMLElement => {
	let scroller: HTMLElement | null = element;
	while (
		scroller &&
		!(
			getComputedStyle(scroller).overflowY === "auto" &&
			scroller.scrollHeight > scroller.clientHeight
		)
	)
		scroller = scroller.parentElement;
	if (!scroller) throw new Error("the row is not inside a scroller");
	return scroller;
};
