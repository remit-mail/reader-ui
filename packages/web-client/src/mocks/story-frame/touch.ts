const HOLD_MS = 700;

const touch = (target: HTMLElement, type: string) => {
	const { left, top } = target.getBoundingClientRect();
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			buttons: type === "pointerdown" ? 1 : 0,
			pointerType: "touch",
			pointerId: 1,
			isPrimary: true,
			clientX: left + 20,
			clientY: top + 10,
		}),
	);
};

/** A held finger, with the click that a browser sends once it lifts. */
export const longPress = async (target: HTMLElement): Promise<void> => {
	touch(target, "pointerdown");
	await new Promise((resolve) => setTimeout(resolve, HOLD_MS));
	touch(target, "pointerup");
	touch(target, "click");
};

/** Pulls the list under `target` down, far enough to refresh it. */
export const pullDown = (target: HTMLElement): void => {
	const { left, top } = target.getBoundingClientRect();
	const finger = (type: string, dy: number) =>
		target.dispatchEvent(
			new TouchEvent(type, {
				bubbles: true,
				cancelable: true,
				touches:
					type === "touchend"
						? []
						: [
								new Touch({
									identifier: 1,
									target,
									pageX: left + 20,
									pageY: top + dy,
								}),
							],
			}),
		);
	finger("touchstart", 0);
	for (let dy = 10; dy <= 200; dy += 10) finger("touchmove", dy);
	finger("touchend", 200);
};
