import { CircleCheck, Unplug } from "../icons.js";
import { McpErrorNotice } from "./mcp-error-notice.js";
import { McpPage, type McpPageError, type McpPermission } from "./mcp-page.js";
import { McpPermissionList } from "./mcp-permission-list.js";
import { Alert, AlertDescription } from "./ui/alert.js";
import { Button } from "./ui/button.js";

export interface McpConnectedApp {
	clientId: string;
	name: string;
	permissions: readonly McpPermission[];
	connectedOn: string;
}

export interface McpConnectedAppsPageProps {
	apps: readonly McpConnectedApp[];
	disconnected?: string;
	error?: McpPageError;
}

function AppRow({ app }: { app: McpConnectedApp }) {
	return (
		<li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="truncate font-medium text-foreground">{app.name}</p>
					<p className="text-xs text-muted-foreground">
						Connected on {app.connectedOn}
					</p>
				</div>
				<form method="post">
					<input type="hidden" name="client_id" value={app.clientId} />
					<Button
						type="submit"
						variant="destructive"
						size="sm"
						aria-label={`Disconnect ${app.name}`}
					>
						<Unplug aria-hidden="true" />
						Disconnect
					</Button>
				</form>
			</div>
			<McpPermissionList permissions={app.permissions} />
		</li>
	);
}

export function McpConnectedAppsPage({
	apps,
	disconnected,
	error,
}: McpConnectedAppsPageProps) {
	return (
		<McpPage
			heading="Connected apps"
			intro="These apps can use your mail. Disconnecting one signs it out at once."
		>
			{error && <McpErrorNotice error={error} />}
			{disconnected && (
				<Alert role="status" className="*:[svg]:text-success">
					<CircleCheck aria-hidden="true" />
					<AlertDescription>
						Disconnected {disconnected}. It can no longer use your mail.
					</AlertDescription>
				</Alert>
			)}
			{apps.length === 0 ? (
				<p className="text-dense text-muted-foreground">
					No apps are connected. Add remit as a connector in Claude to connect
					one.
				</p>
			) : (
				<ul className="flex flex-col divide-y divide-border">
					{apps.map((app) => (
						<AppRow key={app.clientId} app={app} />
					))}
				</ul>
			)}
		</McpPage>
	);
}
