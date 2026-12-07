/**
 * The calendar entries inside the window a request asked for.
 *
 * The panes read a week at a time and hold several weeks at once, so a server
 * that answered every window with the same list would draw each day's events
 * once per window it appears in.
 */
export const instancesWithin = <Item>(
	url: URL,
	items: readonly Item[],
	timestamp: (item: Item) => string,
): Item[] => {
	const from = Date.parse(url.searchParams.get("from") ?? "");
	const to = Date.parse(url.searchParams.get("to") ?? "");
	if (Number.isNaN(from) || Number.isNaN(to)) return [...items];
	return items.filter((item) => {
		const time = Date.parse(timestamp(item));
		return time >= from && time < to;
	});
};
