/**
 * Settings › Advanced: the two halves of moving a configuration between
 * instances (#1021). Export writes the file this instance is set up with;
 * import reads one back in through the wizard.
 *
 * A failed export says so where the button is. A dead download control is the
 * worse outcome: the reader cannot tell whether it saved, whether it is broken,
 * or whether they missed something.
 */

import {
	Alert,
	AlertDescription,
	AlertTitle,
	Badge,
	Button,
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@remit/ui";
import {
	CircleAlert,
	Download,
	FileBraces,
	LoaderCircle,
} from "@remit/ui/icons";
import { getRuntimeConfig } from "../../runtime-config";

export interface ConfigExportCardProps {
	fileName: string;
	state?: "ready" | "downloading" | "failed";
	/** The server's own words, kept for a bug report. */
	error?: string;
	onDownload?: () => void;
	onImport?: () => void;
}

export function ConfigExportCard({
	fileName,
	state = "ready",
	error,
	onDownload,
	onImport,
}: ConfigExportCardProps) {
	const downloading = state === "downloading";
	const hasRemitCommand = getRuntimeConfig().updateMode === "self";
	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<h3>Configuration file</h3>
				</CardTitle>
			</CardHeader>
			<CardContent>
				<p className="text-dense text-muted-foreground">
					One versioned JSON document carrying every setting this instance
					holds: accounts and their servers, folder roles, rules, labels,
					flagged senders and appearance. No passwords and no OAuth tokens — you
					sign in again wherever you import it.
				</p>
				{state === "failed" && (
					<Alert variant="destructive" className="mt-3">
						<CircleAlert aria-hidden="true" />
						<AlertTitle>The config file could not be written.</AlertTitle>
						<AlertDescription className="grid gap-2">
							<div>
								Nothing was downloaded. Try again
								{hasRemitCommand && (
									<>
										{" "}
										— if it keeps failing, use <code>remit config save</code> on
										the host in the meantime
									</>
								)}
								.
							</div>
							{error && <code className="text-xs wrap-anywhere">{error}</code>}
						</AlertDescription>
					</Alert>
				)}
				<div className="mt-3 flex flex-wrap items-center gap-2">
					<Button
						variant="secondary"
						size="sm"
						disabled={downloading}
						onClick={onDownload}
					>
						{downloading ? (
							<LoaderCircle className="size-3.5 animate-spin" />
						) : (
							<Download className="size-3.5" />
						)}
						{downloading ? "Preparing…" : `Download ${fileName}`}
					</Button>
					<Badge variant="secondary">no passwords</Badge>
				</div>
				{hasRemitCommand && (
					<p className="mt-3 text-xs text-faint">
						On the host, the same file comes from{" "}
						<code className="rounded-md bg-muted px-1 py-0.5">
							remit config save ~/{fileName}
						</code>
						.
					</p>
				)}
				<div className="mt-5 border-t border-border pt-4">
					<p className="text-dense font-medium text-foreground">
						Import a config file
					</p>
					<p className="mt-1 text-dense text-muted-foreground">
						Read a file from another Reader into this one. It shows what will
						change before anything is written, and asks for each account's
						credentials afterwards.
					</p>
					<Button
						className="mt-3"
						variant="secondary"
						size="sm"
						onClick={onImport}
					>
						<FileBraces />
						Import a config file
					</Button>
				</div>
			</CardContent>
		</Card>
	);
}
