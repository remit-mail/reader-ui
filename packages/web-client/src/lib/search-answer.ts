import { normalizeSearchQuery } from "./search-query";

/**
 * What a list may show under the text in the field.
 *
 * - `answered`: its rows answer that text.
 * - `kept`: they answer the text before a letter was added or removed. The list
 *   keeps them and says that it is searching.
 * - `waiting`: they answer something else, so the list shows none of them.
 */
export type SearchAnswer = "answered" | "kept" | "waiting";

export const searchAnswer = (
	answeredQuery: string,
	typedQuery: string,
): SearchAnswer => {
	const answered = normalizeSearchQuery(answeredQuery);
	const typed = normalizeSearchQuery(typedQuery);
	if (typed === "" || typed === answered) return "answered";
	if (answered === "") return "waiting";
	return typed.startsWith(answered) || answered.startsWith(typed)
		? "kept"
		: "waiting";
};
