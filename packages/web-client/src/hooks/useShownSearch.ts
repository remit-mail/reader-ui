import { useState } from "react";
import { useMailContext } from "../lib/mail-context";
import { type SearchAnswer, searchAnswer } from "../lib/search-answer";
import { normalizeSearchQuery } from "../lib/search-query";

export interface ShownSearch {
	/** The search the list shows, which can be older than the text in the field. */
	query: string;
	answer: SearchAnswer;
}

/**
 * The search a list shows while the answer to the typed one is on its way.
 *
 * The list asks for the committed search and shows this one. Its rows, counts
 * and headings then change together, and once: an answer to text the reader has
 * typed past is never shown.
 *
 * @param isAnswered Whether the committed search has its rows, or has failed.
 */
export function useShownSearch(isAnswered: boolean): ShownSearch {
	const { searchInput, searchQuery } = useMailContext();
	const [answered, setAnswered] = useState("");
	const committed = normalizeSearchQuery(searchQuery);
	const typed = normalizeSearchQuery(searchInput);
	if (
		isAnswered &&
		committed === typed &&
		committed !== normalizeSearchQuery(answered)
	)
		setAnswered(searchQuery);
	const answer = searchAnswer(answered, searchInput);
	return {
		query: typed === "" || answer === "waiting" ? searchQuery : answered,
		answer,
	};
}
