import {
	configOperationsGetConfigQueryKey,
	userSettingsOperationsClearClassificationProviderMutation,
	userSettingsOperationsConnectOpenRouterMutation,
	userSettingsOperationsGetUserSettingsOptions,
	userSettingsOperationsTestClassificationProviderMutation,
	userSettingsOperationsUpdateUserSettingsMutation,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import type { RemitImapUserSettingsResponse } from "@remit/api-http-client/types.gen.ts";
import {
	type QueryClient,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

const storeSettings =
	(queryClient: QueryClient) => (settings: RemitImapUserSettingsResponse) => {
		queryClient.setQueryData(
			userSettingsOperationsGetUserSettingsOptions().queryKey,
			settings,
		);
	};

/** The accounts say whether their mail may go to the provider that is set. */
const storeProvider =
	(queryClient: QueryClient) => (settings: RemitImapUserSettingsResponse) => {
		storeSettings(queryClient)(settings);
		void queryClient.invalidateQueries({
			queryKey: configOperationsGetConfigQueryKey(),
		});
	};

export const useClassificationSettings = () =>
	useQuery({
		...userSettingsOperationsGetUserSettingsOptions(),
	});

export const useSaveClassification = () => {
	const queryClient = useQueryClient();
	return useMutation({
		...userSettingsOperationsUpdateUserSettingsMutation(),
		onSuccess: (settings, { body }) => {
			const store =
				body.classificationBaseUrl === undefined
					? storeSettings
					: storeProvider;
			store(queryClient)(settings);
		},
	});
};

export const useClearClassification = () => {
	const queryClient = useQueryClient();
	return useMutation({
		...userSettingsOperationsClearClassificationProviderMutation(),
		onSuccess: storeProvider(queryClient),
	});
};

export const useConnectOpenRouter = () => {
	const queryClient = useQueryClient();
	return useMutation({
		...userSettingsOperationsConnectOpenRouterMutation(),
		onSuccess: storeProvider(queryClient),
	});
};

export const useTestClassification = () =>
	useMutation({
		...userSettingsOperationsTestClassificationProviderMutation(),
	});
