import { client } from "@remit/api-http-client/client.gen.ts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { wrapHttpFailure } from "../lib/api";
import { taggedFetch } from "../lib/network-error";

// Written by hand until `@remit/api-http-client` has these two calls. The
// generated ones replace all of this but `useHasConnector`.
export interface ConnectedApp {
	clientId: string;
	name: string;
	permissions: { scope: string; description: string }[];
	connectedAt: number;
}

export interface ConnectedAppsResponse {
	items: ConnectedApp[];
}

const CONNECTED_APPS_KEY = ["connected-apps"];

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
	useQuery({
		queryKey: CONNECTED_APPS_KEY,
		queryFn: async ({ signal }) => {
			const { data } = await client.get<
				{ 200: ConnectedAppsResponse },
				unknown,
				true
			>({ url: "/connected-apps", signal, throwOnError: true });
			return data;
		},
		enabled,
	});

export const useDisconnectApp = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ clientId }: ConnectedApp) =>
			client.delete({
				url: "/connected-apps/{clientId}",
				path: { clientId },
				throwOnError: true,
			}),
		networkMode: "always",
		onSuccess: (_, { clientId }) => {
			queryClient.setQueryData<ConnectedAppsResponse>(
				CONNECTED_APPS_KEY,
				(list) =>
					list && {
						items: list.items.filter((app) => app.clientId !== clientId),
					},
			);
			// A list asked for before this would bring the app back.
			void queryClient.invalidateQueries({ queryKey: CONNECTED_APPS_KEY });
		},
	});
};
