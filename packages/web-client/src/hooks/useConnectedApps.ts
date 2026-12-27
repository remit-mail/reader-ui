import {
	connectedAppOperationsListConnectedAppsOptions,
	connectedAppOperationsListConnectedAppsQueryKey,
} from "@remit/api-http-client/@tanstack/react-query.gen.ts";
import { connectedAppOperationsDisconnectApp } from "@remit/api-http-client/sdk.gen.ts";
import type {
	RemitImapConnectedApp,
	RemitImapConnectedAppListResponse,
} from "@remit/api-http-client/types.gen.ts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { wrapHttpFailure } from "../lib/api";
import { taggedFetch } from "../lib/network-error";

const CONNECTOR_METADATA_PATH = "/.well-known/oauth-protected-resource/mcp";

/**
 * Whether the server has its MCP connector on. It answers 404 when it is off. The
 * list can't tell: a self-hosted server with the connector off sends an empty one.
 */
export const useHasConnector = () =>
	useQuery({
		queryKey: ["has-connector"],
		queryFn: async ({ signal }) => {
			const response = await taggedFetch(CONNECTOR_METADATA_PATH, { signal });
			if (response.status === 404) return false;
			if (!response.ok) throw wrapHttpFailure(undefined, response.status);
			// A proxy's own page isn't JSON and says nothing about the connector.
			await response.json();
			return true;
		},
	});

export const useConnectedApps = (enabled: boolean) =>
	useQuery({ ...connectedAppOperationsListConnectedAppsOptions(), enabled });

export const useDisconnectApp = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ clientId }: RemitImapConnectedApp) =>
			connectedAppOperationsDisconnectApp({
				path: { clientId },
				throwOnError: true,
			}),
		networkMode: "always",
		onSuccess: (_, { clientId }) => {
			const queryKey = connectedAppOperationsListConnectedAppsQueryKey();
			queryClient.setQueryData<RemitImapConnectedAppListResponse>(
				queryKey,
				(list) =>
					list && {
						items: list.items.filter((app) => app.clientId !== clientId),
					},
			);
			// A list asked for before this would bring the app back.
			void queryClient.invalidateQueries({ queryKey });
		},
	});
};
