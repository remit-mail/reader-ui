const CONTROLS =
	'a[href], button, input, select, textarea, iframe, [tabindex], [contenteditable]:not([contenteditable="false"])';

/** The first control inside `container` that Tab would reach. */
export function firstControl(container: HTMLElement): HTMLElement | undefined {
	return [...container.querySelectorAll<HTMLElement>(CONTROLS)].find(
		(control) => {
			if (Number(control.getAttribute("tabindex") ?? 0) < 0) return false;
			if (control.matches(":disabled")) return false;
			if (control.closest("[inert], [hidden], [aria-hidden='true']"))
				return false;
			const { display, visibility } = getComputedStyle(control);
			return display !== "none" && visibility !== "hidden";
		},
	);
}
