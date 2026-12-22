const TEXT_FIELD =
	"textarea, [contenteditable], input:not([type=checkbox]):not([type=radio]):not([type=file])";

const typed = new Set<HTMLElement>();

/** Remember each field the user types in, whichever form it belongs to. */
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
 * it empties or leaves the page, or when it is the search the address holds.
 */
export const holdsTypedText = (): boolean => {
	const search = new URLSearchParams(location.search).get("q");
	for (const field of typed) {
		const text = (
			"value" in field ? String(field.value) : (field.textContent ?? "")
		).trim();
		if (!field.isConnected || text === "" || text === search)
			typed.delete(field);
	}
	return typed.size > 0;
};
