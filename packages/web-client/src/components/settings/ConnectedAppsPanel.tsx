import type { RemitImapConnectedApp } from "@remit/api-http-client/types.gen.ts";
import {
	Alert,
	AlertDescription,
	Button,
	FailureAlert,
	McpPermissionList,
	Skeleton,
} from "@remit/ui";
import { CircleCheck, Unplug } from "@remit/ui/icons";
import {
	useConnectedApps,
	useDisconnectApp,
	useHasConnector,
} from "../../hooks/useConnectedApps";
import { useNoConnection } from "../../hooks/useNoConnection";
import {
	buildBugReportContext,
	buildGitHubIssueUrl,
} from "../../lib/bug-report";
import { whyItFailed } from "../../lib/error-classifier";
import { formatDatePreset } from "../../lib/format";
import { getRuntimeConfig } from "../../runtime-config";
import { SettingsOffline } from "./SettingsOffline";

function ConnectorMissing() {
	const hasRemitCommand = getRuntimeConfig().updateMode === "self";
	return (
		<div className="space-y-3 text-dense text-muted-foreground">
			<p className="font-medium text-foreground">
				No connector found at this address
			</p>
			<p>
				Apps such as Claude reach your mail through remit's connector, which is
				off here.
			</p>
			{hasRemitCommand && (
				<>
					<p>
						The person who runs this server turns it on with one command on the
						server:
					</p>
					<code className="block rounded-md bg-muted px-2.5 py-2 text-xs text-foreground wrap-anywhere">
						remit mcp enable
					</code>
				</>
			)}
		</div>
	);
}

/** The outcome is above the list, where a press further down doesn't show it. */
const focusOutcome = (outcome: HTMLElement | null) => outcome?.focus();

/** What a failed disconnect says in public. It leaves out which app it was. */
const reportHref = (error: unknown): string =>
	buildGitHubIssueUrl(
		buildBugReportContext({
			title: "Bug: Couldn't disconnect an app",
			errorMessage: `Couldn't disconnect an app: ${whyItFailed(error)}`,
		}),
	);

function AppRow({
	app,
	busy,
	onDisconnect,
}: {
	app: RemitImapConnectedApp;
	busy: boolean;
	onDisconnect: () => void;
}) {
	return (
		<li className="flex flex-col gap-3 px-3 py-4">
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="truncate font-medium text-foreground">{app.name}</p>
					<p className="text-xs text-muted-foreground">
						Connected on {formatDatePreset(app.connectedAt, "long")}
					</p>
				</div>
				<Button
					variant="destructive"
					size="sm"
					className="min-h-11 desktop:min-h-7"
					aria-label={`Disconnect ${app.name}`}
					disabled={busy}
					onClick={onDisconnect}
				>
					<Unplug aria-hidden="true" />
					Disconnect
				</Button>
			</div>
			<McpPermissionList permissions={app.permissions} />
		</li>
	);
}

function ConnectedAppsList({
	apps,
}: {
	apps: readonly RemitImapConnectedApp[];
}) {
	const disconnect = useDisconnectApp();
	return (
		<div className="space-y-4">
			{apps.length > 0 && (
				<p className="text-dense text-muted-foreground">
					These apps can use your mail. Disconnecting one signs it out at once.
				</p>
			)}
			{disconnect.isError && (
				<FailureAlert
					ref={focusOutcome}
					tabIndex={-1}
					className="outline-none"
					title={`Couldn't disconnect ${disconnect.variables.name}`}
					error={whyItFailed(disconnect.error)}
					reportHref={reportHref(disconnect.error)}
				/>
			)}
			{disconnect.isSuccess && (
				<Alert
					ref={focusOutcome}
					tabIndex={-1}
					role="status"
					className="outline-none *:[svg]:text-success"
				>
					<CircleCheck aria-hidden="true" />
					<AlertDescription>
						Disconnected {disconnect.variables.name}. It can no longer use your
						mail.
					</AlertDescription>
				</Alert>
			)}
			{apps.length === 0 ? (
				<p className="text-dense text-muted-foreground">
					No apps are connected. Add remit as a connector in Claude to connect
					one.
				</p>
			) : (
				<ul className="divide-y divide-border rounded-md border border-border">
					{apps.map((app) => (
						<AppRow
							key={app.clientId}
							app={app}
							busy={disconnect.isPending}
							onDisconnect={() => disconnect.mutate(app)}
						/>
					))}
				</ul>
			)}
		</div>
	);
}

/** The apps that can use this person's mail, each with its Disconnect. */
export function ConnectedAppsPanel() {
	const connector = useHasConnector();
	const connectedApps = useConnectedApps(connector.data === true);
	const isOffline = useNoConnection(connector, connectedApps);

	if (isOffline) return <SettingsOffline />;
	if (connector.data === false) return <ConnectorMissing />;
	if (connectedApps.data) {
		return <ConnectedAppsList apps={connectedApps.data.items} />;
	}
	const failed = [connector, connectedApps].find((query) => query.isError);
	if (failed) {
		return (
			<FailureAlert
				title="Couldn't check for connected apps"
				error={whyItFailed(failed.error)}
				onRetry={() => void failed.refetch()}
			/>
		);
	}
	return (
		<Skeleton
			className="h-24"
			aria-busy="true"
			aria-label="Loading connected apps"
		/>
	);
}
