import { connectedAppsUrl, McpPage, type McpPermission } from "./mcp-page.js";
import { McpPermissionList } from "./mcp-permission-list.js";
import { Button } from "./ui/button.js";
import { Field, FieldLabel } from "./ui/field.js";

export interface McpConsentPageProps {
	clientName: string;
	permissions: readonly McpPermission[];
	oauthQuery: string;
	offerOperatorGrant: boolean;
	/** The address of the app, such as "https://mail.example.com". */
	appUrl: string;
}

export function McpConsentPage({
	clientName,
	permissions,
	oauthQuery,
	offerOperatorGrant,
	appUrl,
}: McpConsentPageProps) {
	return (
		<McpPage
			heading={`Allow ${clientName} to use your mail?`}
			intro={`${clientName} asks to:`}
		>
			<McpPermissionList permissions={permissions} />
			<p className="text-xs text-muted-foreground">
				You can disconnect it at any time from{" "}
				<a
					href={connectedAppsUrl(appUrl)}
					className="underline underline-offset-2"
				>
					connected apps
				</a>
				.
			</p>
			<form method="post" className="flex flex-col gap-2">
				<input type="hidden" name="oauth_query" value={oauthQuery} />
				{offerOperatorGrant && (
					// The server sends this page as plain HTML and its policy blocks
					// scripts, so Fabric's scripted checkbox could never be ticked.
					<Field orientation="horizontal" className="min-h-11">
						<input
							id="mcp-operator"
							type="checkbox"
							name="operator"
							value="true"
							className="size-4 accent-primary"
						/>
						<FieldLabel htmlFor="mcp-operator">
							Grant operator access
						</FieldLabel>
					</Field>
				)}
				<div className="flex gap-2">
					<Button
						type="submit"
						name="accept"
						value="false"
						variant="secondary"
						className="flex-1"
					>
						Deny
					</Button>
					<Button type="submit" name="accept" value="true" className="flex-1">
						Allow
					</Button>
				</div>
			</form>
		</McpPage>
	);
}
