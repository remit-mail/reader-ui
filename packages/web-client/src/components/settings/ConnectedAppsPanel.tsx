import { ButtonLink, FailureAlert, Skeleton } from "@remit/ui";
import { ExternalLink } from "@remit/ui/icons";
import { useQuery } from "@tanstack/react-query";
import { wrapHttpFailure } from "../../lib/api";
import { taggedFetch } from "../../lib/network-error";

const CONNECTOR_METADATA_PATH = "/.well-known/oauth-protected-resource/mcp";

/**
 * Where the MCP connector lists its connected apps, or null when the server
 * answers 404: it has no connector to name. The connector may have an address
 * of its own, so its OAuth metadata (RFC 9728) names it.
 */
const fetchConnectedAppsUrl = async ({
	signal,
}: {
	signal: AbortSignal;
}): Promise<string | null> => {
	const response = await taggedFetch(CONNECTOR_METADATA_PATH, { signal });
	if (response.status === 404) return null;
	if (!response.ok) throw wrapHttpFailure(undefined, response.status);
	const metadata: { authorization_servers: [string] } = await response.json();
	return new URL("/apps", metadata.authorization_servers[0]).href;
};

function ConnectorMissing() {
	return (
		<div className="space-y-3 text-dense text-muted-foreground">
			<p className="font-medium text-foreground">
				No connector found at this address
			</p>
			<p>
				Apps such as Claude reach your mail through remit's connector, which is
				off until someone turns it on. The person who runs this server does that
				with one command on the server:
			</p>
			<code className="block rounded-md bg-muted px-2.5 py-2 text-xs text-foreground wrap-anywhere">
				remit mcp enable https://mcp.example.com
			</code>
			<p>
				Put in an address that is only for the connector and leads to the same
				server.
			</p>
			<p>
				Is it already on? Then your connected apps are at the connector's own
				address, followed by <code>/apps</code>.
			</p>
		</div>
	);
}

/** The way to the connector's own page, which lists and disconnects apps. */
export function ConnectedAppsPanel() {
	const connectedApps = useQuery({
		queryKey: ["connected-apps-url"],
		queryFn: fetchConnectedAppsUrl,
	});
	if (connectedApps.isPending) return <Skeleton className="h-24" />;
	if (connectedApps.isError) {
		return (
			<FailureAlert
				title="Couldn't check for connected apps"
				error={connectedApps.error}
				onRetry={() => void connectedApps.refetch()}
			/>
		);
	}
	if (connectedApps.data === null) return <ConnectorMissing />;
	return (
		<div className="space-y-3">
			<p className="text-dense text-muted-foreground">
				See which apps can use your mail and what each one may do. You can
				disconnect an app there, which signs it out at once.
			</p>
			<ButtonLink
				variant="secondary"
				href={connectedApps.data}
				target="_blank"
				rel="noopener noreferrer"
			>
				<ExternalLink />
				Open connected apps
			</ButtonLink>
		</div>
	);
}
