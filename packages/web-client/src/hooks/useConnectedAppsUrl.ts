import { useQuery } from "@tanstack/react-query";
import { wrapHttpFailure } from "../lib/api";
import { taggedFetch } from "../lib/network-error";

const CONNECTOR_METADATA_PATH = "/.well-known/oauth-protected-resource/mcp";

/**
 * Where the MCP connector lists its connected apps, or null on a server
 * without one. The connector may have an address of its own, so its OAuth
 * metadata (RFC 9728) names it. A server without the connector answers 404, or
 * the app's own page when it serves that for every unknown path.
 */
const fetchConnectedAppsUrl = async ({
	signal,
}: {
	signal: AbortSignal;
}): Promise<string | null> => {
	const response = await taggedFetch(CONNECTOR_METADATA_PATH, { signal });
	const isAppPage = response.headers
		.get("content-type")
		?.startsWith("text/html");
	if (response.status === 404 || (response.ok && isAppPage)) return null;
	if (!response.ok) throw wrapHttpFailure(undefined, response.status);
	const metadata: { authorization_servers: [string] } = await response.json();
	return new URL("/apps", metadata.authorization_servers[0]).href;
};

export const useConnectedAppsUrl = () =>
	useQuery({
		queryKey: ["connected-apps-url"],
		queryFn: fetchConnectedAppsUrl,
	});
