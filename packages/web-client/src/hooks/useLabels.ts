import {
	labelDetailOperationsDeleteLabelMutation,
	labelDetailOperationsUpdateLabelMutation,
	labelOperationsCreateLabelMutation,
	labelOperationsListLabelsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { labelOperationsListLabels } from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapLabelColor,
	RemitImapLabelResponse,
	RemitImapUpdateLabelInput,
} from "@remit/api-http-client/types.gen.ts";
import {
	queryOptions,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";
import { useCallback } from "react";
import { listPages } from "../lib/list-pages";
import { invalidateSidebar } from "../lib/sidebar";
import { useNoConnection } from "./useNoConnection";

/**
 * The query key the settings label list reads. Every label mutation invalidates
 * it and the sidebar on success, so neither the settings list nor a label picker
 * goes stale after a label is created, renamed, recolored, or deleted
 * (issue #26).
 */
export const buildLabelListKey = (accountId: string) =>
	labelOperationsListLabelsQueryKey({ path: { accountId } });

const listAllLabels = async (
	accountId: string,
): Promise<RemitImapLabelResponse[]> => {
	const labels: RemitImapLabelResponse[] = [];
	const pages = listPages(async (continuationToken) => {
		const { data } = await labelOperationsListLabels({
			path: { accountId },
			query: { continuationToken },
			throwOnError: true,
		});
		return data;
	});
	for await (const items of pages) labels.push(...items);
	return labels;
};

export const labelListOptions = (accountId: string) =>
	queryOptions({
		queryKey: buildLabelListKey(accountId),
		queryFn: () => listAllLabels(accountId),
	});

const NO_LABELS: RemitImapLabelResponse[] = [];

/**
 * The user's labels with how many filters apply each, for the label settings.
 * Everything that only names a label reads it off `useSidebar`. Labels belong to
 * the user rather than to one account, so any of their accounts answers for all
 * of them.
 */
export const useLabelList = (accountId: string | undefined) => {
	const query = useQuery({
		...labelListOptions(accountId ?? ""),
		enabled: !!accountId,
	});
	const isOffline = useNoConnection(query);

	return {
		labels: query.data ?? NO_LABELS,
		isPending: query.isPending,
		isOffline,
		isError: query.isError,
		error: query.error,
		refetch: query.refetch,
	};
};

export const useCreateLabel = (accountId: string | undefined) => {
	const queryClient = useQueryClient();
	const mutation = useMutation({
		...labelOperationsCreateLabelMutation(),
		onSuccess: () => {
			if (!accountId) return;
			queryClient.invalidateQueries({ queryKey: buildLabelListKey(accountId) });
			void invalidateSidebar(queryClient);
		},
	});
	const { mutateAsync } = mutation;

	const createLabel = useCallback(
		(name: string, color: RemitImapLabelColor = "Default") => {
			if (!accountId) return Promise.reject(new Error("No account"));
			return mutateAsync({ path: { accountId }, body: { name, color } });
		},
		[accountId, mutateAsync],
	);

	return {
		createLabel,
		isPending: mutation.isPending,
		isError: mutation.isError,
		error: mutation.error,
		reset: mutation.reset,
	};
};

export const useUpdateLabel = (accountId: string | undefined) => {
	const queryClient = useQueryClient();
	const mutation = useMutation({
		...labelDetailOperationsUpdateLabelMutation(),
		onSuccess: () => {
			if (!accountId) return;
			queryClient.invalidateQueries({ queryKey: buildLabelListKey(accountId) });
			void invalidateSidebar(queryClient);
		},
	});
	const { mutate } = mutation;

	const updateLabel = useCallback(
		(labelId: string, input: RemitImapUpdateLabelInput) => {
			if (!accountId) return;
			mutate({ path: { accountId, labelId }, body: input });
		},
		[accountId, mutate],
	);

	return {
		updateLabel,
		isPending: mutation.isPending,
		updatingLabelId: mutation.isPending
			? mutation.variables?.path.labelId
			: undefined,
	};
};

export const useDeleteLabel = (accountId: string | undefined) => {
	const queryClient = useQueryClient();
	const mutation = useMutation({
		...labelDetailOperationsDeleteLabelMutation(),
		onSuccess: () => {
			if (!accountId) return;
			queryClient.invalidateQueries({ queryKey: buildLabelListKey(accountId) });
			void invalidateSidebar(queryClient);
		},
	});
	const { mutate } = mutation;

	const deleteLabel = useCallback(
		(labelId: string) => {
			if (!accountId) return;
			mutate({ path: { accountId, labelId } });
		},
		[accountId, mutate],
	);

	return {
		deleteLabel,
		isPending: mutation.isPending,
		deletingLabelId: mutation.isPending
			? mutation.variables?.path.labelId
			: undefined,
	};
};
