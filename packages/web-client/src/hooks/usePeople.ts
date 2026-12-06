import { peopleOperationsListPeopleOptions } from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { useQuery } from "@tanstack/react-query";
import { isNotFound } from "../lib/error-classifier";

const peopleQueryOptions = () => ({
	...peopleOperationsListPeopleOptions(),
	retry: false,
});

/**
 * The People list is unavailable on servers that return 404.
 */
export const usePeople = (enabled = true) => {
	const query = useQuery({ ...peopleQueryOptions(), enabled });

	return {
		...query,
		unavailable: query.isError && isNotFound(query.error),
	};
};
