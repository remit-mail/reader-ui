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
		// Whether an account's mail may go out is asked again for another provider.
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
		onSuccess: storeSettings(queryClient),
	});
};

export const useClearClassification = () => {
	const queryClient = useQueryClient();
	return useMutation({
		...userSettingsOperationsClearClassificationProviderMutation(),
		onSuccess: storeSettings(queryClient),
	});
};

export const useConnectOpenRouter = () => {
	const queryClient = useQueryClient();
	return useMutation({
		...userSettingsOperationsConnectOpenRouterMutation(),
		onSuccess: storeSettings(queryClient),
	});
};

export const useTestClassification = () =>
	useMutation({
		...userSettingsOperationsTestClassificationProviderMutation(),
	});
