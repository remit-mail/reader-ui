import type { QueryKey } from "@tanstack/react-query";
import { useState } from "react";
import { useMailContext } from "../lib/mail-context";
import { type SearchAnswer, searchAnswer } from "../lib/search-answer";
import { normalizeSearchQuery } from "../lib/search-query";
import {
	type ThreadListing,
	type ThreadListingOptions,
	type ThreadPage,
	useThreadListing,
} from "./useThreadListing";

export interface ShownSearch {
	/** The search the list shows, which can be older than the text in the field. */
	query: string;
	answer: SearchAnswer;
}

/** The listing while its rows answer another search than the one typed. */
const NO_ANSWER = {
	threads: [],
	pageCount: 0,
	isLoading: true,
	isOffline: false,
	isError: false,
	hasNextPage: false,
};

const isAnswered = ({
	pageCount,
	isPlaceholderData,
	isOffline,
	isError,
}: ThreadListing) =>
	(pageCount > 0 && !isPlaceholderData) || isOffline || isError;

/**
 * The search a list shows while the answer to the typed one is on its way, and
 * the rows that answer it.
 *
 * The list asks for the committed search and shows this one. Its rows, counts
 * and headings then change together, and once: an answer to text the reader has
 * typed past is never shown.
 *
 * @param optionsFor The request the list makes for a search.
 */
export function useShownSearch<Page extends ThreadPage, Key extends QueryKey>(
	optionsFor: (query: string) => ThreadListingOptions<Page, Key>,
): { shownSearch: ShownSearch; listing: ThreadListing } {
	const { searchInput, searchQuery } = useMailContext();
	const [answered, setAnswered] = useState("");
	const asked = useThreadListing(optionsFor(searchQuery));
	const committed = normalizeSearchQuery(searchQuery);
	const typed = normalizeSearchQuery(searchInput);
	if (
		isAnswered(asked) &&
		committed === typed &&
		committed !== normalizeSearchQuery(answered)
	)
		setAnswered(searchQuery);
	const answer = searchAnswer(answered, searchInput);
	const query = typed === "" || answer === "waiting" ? searchQuery : answered;

	// Only `asked` asks. This reads the answer that is already there.
	const kept = useThreadListing({ ...optionsFor(query), enabled: false });
	const isKept = query !== searchQuery;
	const shown = isKept ? kept : asked;
	const isWaiting = answer === "waiting" || (isKept && !isAnswered(kept));
	return {
		shownSearch: { query, answer },
		listing: isWaiting ? { ...shown, ...NO_ANSWER } : shown,
	};
}
