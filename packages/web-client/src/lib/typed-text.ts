const TEXT_FIELD =
	"textarea, [contenteditable], input:not([type=checkbox]):not([type=radio]):not([type=file]):not([data-own-update-guard])";

const typed = new Set<HTMLElement>();

/**
 * Remember each field the user types in, whichever form it belongs to. The mail
 * search opts out with `data-own-update-guard`: `useSearchField` holds it.
 */
export const trackTypedText = (signal?: AbortSignal): void => {
	document.addEventListener(
		"input",
		({ target }) => {
			if (target instanceof HTMLElement && target.matches(TEXT_FIELD))
				typed.add(target);
		},
		{ capture: true, signal },
	);
};

/**
 * Whether a reload would lose text the user typed. A field stops counting when
 * it empties or leaves the page.
 */
export const holdsTypedText = (): boolean => {
	for (const field of typed) {
		const text = (
			"value" in field ? String(field.value) : (field.textContent ?? "")
		).trim();
		if (!field.isConnected || text === "") typed.delete(field);
	}
	return typed.size > 0;
};
