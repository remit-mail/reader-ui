import {
	filterDetailOperationsDeleteFilterMutation,
	filterDetailOperationsUpdateFilterMutation,
	filterOperationsListFiltersOptions,
	filterOperationsListFiltersQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import {
	filterOperationsCreateFilter,
	filterOperationsListFilters,
} from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapCreateFilterInput,
	RemitImapFilterResponse,
} from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { mayHaveHappened } from "../lib/error-classifier";
import {
	buildCreateFilterInput,
	isSameRule,
	type OrganizeDraft,
	type OrganizeScope,
} from "../lib/organize/organize-model";
import { useNoConnection } from "./useNoConnection";

/**
 * The query key the filter list reads and both mutations invalidate on success.
 * Extracted so create/delete invalidate exactly the key `useFilterList`
 * subscribes to — a drift here would leave the settings list stale after a
 * filter is created or deleted.
 */
export const buildFilterListKey = (accountId: string) =>
	filterOperationsListFiltersQueryKey({ path: { accountId } });

export const filterListOptions = (accountId: string) =>
	filterOperationsListFiltersOptions({ path: { accountId } });

/**
 * List the account's standing filters (Standing + Temporary). Expired
 * Temporary filters stay in the list — they are shown distinctly, never hidden
 * (RFC 034 Decision 1.2).
 */
export const useFilterList = (accountId: string | undefined) => {
	const query = useQuery({
		...filterListOptions(accountId ?? ""),
		enabled: !!accountId,
	});
	const isOffline = useNoConnection(query);

	return {
		filters: query.data?.items ?? [],
		isPending: query.isPending,
		isOffline,
		isError: query.isError,
		error: query.error,
		refetch: query.refetch,
	};
};

/** A saved rule. One that a retry found on the server comes without its job. */
type SavedFilter = RemitImapFilterResponse & { organizeJobId?: string };

interface CreateFilterRequest {
	path: { accountId: string };
	body: RemitImapCreateFilterInput;
}

const findSavedRule = async ({
	path,
	body,
}: CreateFilterRequest): Promise<SavedFilter | undefined> => {
	let continuationToken: string | undefined;
	do {
		const { data } = await filterOperationsListFilters({
			path,
			query: { continuationToken },
			throwOnError: true,
		});
		const saved = data.items.find((filter) => isSameRule(filter, body));
		if (saved) return saved;
		continuationToken = data.continuationToken;
	} while (continuationToken);
	return undefined;
};

/**
 * Create the standing (`"these and new mail like this"`) or temporary
 * (`"until <date>"`) filter for an organize draft. The two one-time scopes
 * never create a filter (RFC 034 recap) and are not handled here.
 *
 * The server saves every create as a rule of its own. So once a create may have
 * worked, the next one looks for its rule first.
 */
export const useCreateFilter = (accountId: string | undefined) => {
	const queryClient = useQueryClient();
	const [unconfirmed, setUnconfirmed] = useState(false);
	const mutation = useMutation({
		mutationFn: async (request: CreateFilterRequest): Promise<SavedFilter> => {
			const saved = unconfirmed ? await findSavedRule(request) : undefined;
			if (saved) return saved;
			return (
				await filterOperationsCreateFilter({ ...request, throwOnError: true })
			).data;
		},
		onError: (error) =>
			setUnconfirmed((held) => held || mayHaveHappened(error)),
		onSuccess: () => {
			if (!accountId) return;
			queryClient.invalidateQueries({
				queryKey: buildFilterListKey(accountId),
			});
		},
	});
	const { mutate, mutateAsync } = mutation;

	const createFilter = useCallback(
		(
			draft: OrganizeDraft,
			scope: Extract<OrganizeScope, "standing" | "temporary">,
			name: string,
		) => {
			if (!accountId) return;
			mutate({
				path: { accountId },
				body: buildCreateFilterInput(draft, scope, name),
			});
		},
		[accountId, mutate],
	);

	/**
	 * The same create, resolved once the server has the filter, for work that has
	 * to follow it — the pass over the mail already in the mailbox. Chaining that
	 * to the request rather than to the surface is what keeps it running when the
	 * surface is closed while the create is still in flight.
	 *
	 * `undefined` means the create did not land. The failure itself is on
	 * `isError`, which is what the surface reports and retries from, so it is not
	 * raised a second time here.
	 */
	const createFilterAsync = useCallback(
		async (
			draft: OrganizeDraft,
			scope: Extract<OrganizeScope, "standing" | "temporary">,
			name: string,
		): Promise<SavedFilter | undefined> => {
			if (!accountId) return undefined;
			return mutateAsync({
				path: { accountId },
				body: buildCreateFilterInput(draft, scope, name),
			}).then(
				(created) => created,
				() => undefined,
			);
		},
		[accountId, mutateAsync],
	);

	return {
		createFilter,
		createFilterAsync,
		data: mutation.data,
		isPending: mutation.isPending,
		isSuccess: mutation.isSuccess,
		isError: mutation.isError,
		/** The create failed, but the rule may be saved. */
		unconfirmed,
		error: mutation.error,
		reset: mutation.reset,
	};
};

export const useDeleteFilter = (accountId: string | undefined) => {
	const queryClient = useQueryClient();
	const mutation = useMutation({
		...filterDetailOperationsDeleteFilterMutation(),
		onSuccess: () => {
			if (!accountId) return;
			queryClient.invalidateQueries({
				queryKey: buildFilterListKey(accountId),
			});
		},
	});
	const { mutate } = mutation;

	const deleteFilter = useCallback(
		(filterId: string) => {
			if (!accountId) return;
			mutate({ path: { accountId, filterId } });
		},
		[accountId, mutate],
	);

	return {
		deleteFilter,
		isPending: mutation.isPending,
		deletingFilterId: mutation.isPending
			? mutation.variables?.path.filterId
			: undefined,
	};
};

export const useToggleFilter = (accountId: string | undefined) => {
	const queryClient = useQueryClient();
	const mutation = useMutation({
		...filterDetailOperationsUpdateFilterMutation(),
		onSuccess: () => {
			if (!accountId) return;
			queryClient.invalidateQueries({
				queryKey: buildFilterListKey(accountId),
			});
		},
	});
	const { mutate, variables } = mutation;

	const toggleFilter = useCallback(
		(filterId: string, enabled: boolean) => {
			if (!accountId) return;
			mutate({
				path: { accountId, filterId },
				body: { state: enabled ? "Active" : "Disabled" },
			});
		},
		[accountId, mutate],
	);

	const retry = useCallback(() => {
		if (variables) mutate(variables);
	}, [mutate, variables]);

	return {
		toggleFilter,
		retry,
		togglingFilterId: mutation.isPending ? variables?.path.filterId : undefined,
		isError: mutation.isError,
		error: mutation.error,
		enabling: variables?.body?.state === "Active",
	};
};
