const HOLD_MS = 700;

const touch = (target: HTMLElement, type: string, x = 0) => {
	const { left, top } = target.getBoundingClientRect();
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			buttons: type === "pointerup" ? 0 : 1,
			pointerType: "touch",
			pointerId: 1,
			isPrimary: true,
			clientX: left + 20 + x,
			clientY: top + 10,
		}),
	);
};

export const longPress = async (target: HTMLElement): Promise<void> => {
	touch(target, "pointerdown");
	await new Promise((resolve) => setTimeout(resolve, HOLD_MS));
	touch(target, "pointerup");
};

/** A finger that goes sideways by `distance`, to the left when it is negative. */
export const swipe = (target: HTMLElement, distance: number): void => {
	const { left } = target.getBoundingClientRect();
	const from = distance < 0 ? 300 - left : 80 - left;
	touch(target, "pointerdown", from);
	touch(target, "pointermove", from + distance / 2);
	touch(target, "pointermove", from + distance);
	touch(target, "pointerup", from + distance);
};
