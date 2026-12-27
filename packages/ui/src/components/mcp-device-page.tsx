import { McpErrorNotice } from "./mcp-error-notice.js";
import {
	connectedAppsUrl,
	McpPage,
	type McpPageError,
	type McpPermission,
} from "./mcp-page.js";
import { McpPermissionList } from "./mcp-permission-list.js";
import { Button, buttonVariants } from "./ui/button.js";
import { Field, FieldLabel } from "./ui/field.js";
import { Input } from "./ui/input.js";

export type McpDeviceState =
	| { kind: "enter"; userCode: string; error?: McpPageError }
	| {
			kind: "confirm";
			userCode: string;
			/** The name the device registered with, such as "remit on my-laptop". */
			clientName?: string;
			permissions?: readonly McpPermission[];
	  }
	| { kind: "approved" }
	| { kind: "denied" };

export interface McpDevicePageProps {
	state: McpDeviceState;
	/** The address of the app, such as "https://mail.example.com". */
	appUrl: string;
}

function EnterCode({
	userCode,
	error,
}: {
	userCode: string;
	error?: McpPageError;
}) {
	return (
		<McpPage
			heading="Connect a device"
			intro="Enter the code your terminal shows."
		>
			{error && <McpErrorNotice error={error} />}
			<form method="get" className="flex flex-col gap-4">
				<Field>
					<FieldLabel htmlFor="mcp-user-code">Code</FieldLabel>
					<Input
						id="mcp-user-code"
						name="user_code"
						defaultValue={userCode}
						autoComplete="one-time-code"
						autoCapitalize="characters"
						spellCheck={false}
						placeholder="ABCD-EFGH"
						className="font-mono uppercase tracking-widest"
						required
					/>
				</Field>
				<Button type="submit">Continue</Button>
			</form>
		</McpPage>
	);
}

function ConfirmCode({
	userCode,
	clientName,
	permissions = [],
}: Extract<McpDeviceState, { kind: "confirm" }>) {
	return (
		<McpPage
			heading="Approve this device?"
			intro="Only approve if your terminal shows the same code."
		>
			<p className="rounded-md border border-border bg-muted py-3 text-center font-mono text-2xl tracking-widest text-foreground">
				{userCode}
			</p>
			{clientName && (
				<p className="text-dense wrap-anywhere text-foreground">
					<bdi className="font-medium">{clientName}</bdi> asks to use your mail.
				</p>
			)}
			{permissions.length > 0 && (
				<div className="flex flex-col gap-2">
					<p className="text-dense text-muted-foreground">It may:</p>
					<McpPermissionList permissions={permissions} />
				</div>
			)}
			<p className="text-dense text-muted-foreground">
				Approving lets the device use your mail until you disconnect it.
			</p>
			<form method="post" className="flex gap-2">
				<input type="hidden" name="user_code" value={userCode} />
				<Button
					type="submit"
					name="action"
					value="deny"
					variant="secondary"
					className="flex-1"
				>
					Deny
				</Button>
				<Button type="submit" name="action" value="approve" className="flex-1">
					Approve
				</Button>
			</form>
		</McpPage>
	);
}

function Outcome({ approved, appUrl }: { approved: boolean; appUrl: string }) {
	return (
		<McpPage
			heading={approved ? "Device connected" : "Device denied"}
			intro={
				approved
					? "Go back to your terminal; it signs in by itself."
					: "The device gets no access. You can close this page."
			}
		>
			<a
				href={connectedAppsUrl(appUrl)}
				className={buttonVariants({ variant: "secondary" })}
			>
				Manage connected apps
			</a>
		</McpPage>
	);
}

export function McpDevicePage({ state, appUrl }: McpDevicePageProps) {
	if (state.kind === "enter") {
		return <EnterCode userCode={state.userCode} error={state.error} />;
	}
	if (state.kind === "confirm") return <ConfirmCode {...state} />;
	return <Outcome approved={state.kind === "approved"} appUrl={appUrl} />;
}
