import { type ReactNode, useState } from "react";
import {
	CircleCheck,
	Clock,
	CloudOff,
	Download,
	ExternalLink,
	LoaderCircle,
	RotateCcw,
	TriangleAlert,
	X,
} from "../icons.js";
import { cn } from "../lib/cn.js";
import { Badge } from "./reui/badge.js";
import {
	formatRelativeCheck,
	formatReleaseDate,
	type SelfUpdateState,
} from "./self-update.js";
import {
	Alert,
	AlertAction,
	AlertDescription,
	AlertTitle,
} from "./ui/alert.js";
import { Button, buttonVariants } from "./ui/button.js";

export interface SelfUpdateSectionProps {
	state: SelfUpdateState;
	onCheck: () => void;
	/** Opens consent before anything is replaced. */
	onInstall: () => void;
	/**
	 * Clears a finished result from the pane. Required: it is the only exit
	 * from `succeeded` and `rolledBack`, and without it the pane sticks on a
	 * red failure row for good.
	 */
	onDismissResult: () => void;
	/** Fixed "now" so stories and tests read the same relative times. */
	now?: number;
}

function SectionRow({
	children,
	tone,
}: {
	children: ReactNode;
	tone?: "danger";
}) {
	return (
		<div
			className={cn(
				"rounded-md border bg-card px-3 py-3",
				tone === "danger" ? "border-destructive/50" : "border-border",
			)}
		>
			{children}
		</div>
	);
}

/**
 * Updates, in Settings › Advanced.
 *
 * A mail client is read first and administered second, so an available update
 * is stated here and nowhere else — no modal, no interruption, no repeat
 * asking. Applying one is consequential (the server goes away and comes back),
 * so it is never one click from this pane.
 */
export function SelfUpdateSection({
	state,
	onCheck,
	onInstall,
	onDismissResult,
	now = Date.now(),
}: SelfUpdateSectionProps) {
	const [notice, setNotice] = useState<string | null>(null);

	const checking = state.status === "checking";
	const installable = state.status === "available";

	const handleCheck = () => {
		if (checking) {
			setNotice("Already checking. The result appears here in a moment.");
			return;
		}
		setNotice(null);
		onCheck();
	};

	// The pane renders one state at a time, and an undismissed run outcome wins
	// over any check in flight — so a check pressed from the success row would
	// leave the screen unchanged and surface its verdict, right or wrong, only
	// once the banner was dismissed. Retiring the outcome is what makes the
	// press visible, and pressing it is the acknowledgement that retires it.
	const handleCheckAfterResult = () => {
		onDismissResult();
		handleCheck();
	};

	const handleInstall = () => {
		if (
			!installable &&
			state.status !== "rolledBack" &&
			state.status !== "abandoned"
		) {
			setNotice(
				"There is no update to install. Check for updates first — if one is found it appears here.",
			);
			return;
		}
		setNotice(null);
		onInstall();
	};

	const body = ((): ReactNode => {
		switch (state.status) {
			case "upToDate":
				return (
					<SectionRow>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
							<div className="flex min-w-0 items-center gap-2">
								<CircleCheck
									className="size-4 shrink-0 text-success"
									aria-hidden
								/>
								<p className="text-dense text-foreground">
									Remit {state.version} is the latest version.
									<span className="text-faint">
										{" "}
										Checked {formatRelativeCheck(state.checkedAt, now)}.
									</span>
								</p>
							</div>
							<Button
								variant="secondary"
								size="sm"
								className="shrink-0"
								onClick={handleCheck}
							>
								Check again
							</Button>
						</div>
					</SectionRow>
				);

			case "checking":
				return (
					<SectionRow>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
							<div className="flex min-w-0 items-center gap-2">
								<LoaderCircle
									className="size-4 shrink-0 animate-spin text-faint"
									aria-hidden
								/>
								<p className="text-dense text-muted-foreground">
									Looking for a newer version. You are on {state.version}.
								</p>
							</div>
							<Button
								variant="secondary"
								size="sm"
								className="shrink-0"
								onClick={handleCheck}
							>
								Check again
							</Button>
						</div>
					</SectionRow>
				);

			case "neverChecked":
				return (
					<SectionRow>
						<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
							<div className="flex min-w-0 items-start gap-2">
								<Clock
									className="mt-0.5 size-4 shrink-0 text-faint"
									aria-hidden
								/>
								<p className="text-dense text-muted-foreground">
									No update check has run yet. Remit checks for updates on its
									own in the background.
									{state.lastCheckedAt !== undefined && (
										<span className="text-faint">
											{" "}
											Last checked{" "}
											{formatRelativeCheck(state.lastCheckedAt, now)}.
										</span>
									)}
								</p>
							</div>
							<Button
								variant="secondary"
								size="sm"
								className="shrink-0"
								onClick={handleCheck}
							>
								Check now
							</Button>
						</div>
					</SectionRow>
				);

			case "checkFailed":
				return (
					<SectionRow>
						<div className="space-y-2">
							<div className="flex items-start gap-2">
								<CloudOff
									className="mt-0.5 size-4 shrink-0 text-faint"
									aria-hidden
								/>
								<div className="min-w-0 space-y-1">
									<p className="text-dense text-foreground">
										Could not reach the update source.
									</p>
									<p className="text-xs text-muted-foreground">
										{state.reason}
									</p>
									<p className="text-xs text-faint">
										You are still on {state.version} and it keeps working.
										{state.lastCheckedAt !== undefined && (
											<>
												{" "}
												Last successful check{" "}
												{formatRelativeCheck(state.lastCheckedAt, now)}.
											</>
										)}
									</p>
								</div>
							</div>
							<div className="flex justify-end">
								<Button variant="secondary" size="sm" onClick={handleCheck}>
									Try again
								</Button>
							</div>
						</div>
					</SectionRow>
				);

			case "available":
				return (
					<SectionRow>
						<div className="space-y-3">
							<div className="flex flex-wrap items-center gap-2">
								<span className="text-dense font-semibold text-foreground">
									Remit {state.release.version}
								</span>
								<Badge variant="info-light">update available</Badge>
								<span className="text-xs text-faint">
									released {formatReleaseDate(state.release.releasedAt)} · you
									are on {state.version}
								</span>
							</div>
							<p className="text-dense text-muted-foreground">
								{state.release.summary}
							</p>
							<p className="text-xs text-faint">
								Installing restarts Remit, so mail stops loading for about a
								minute. If the new version does not come back up, the one you
								are running now is restored on its own.
							</p>
							<div className="flex flex-wrap items-center gap-2">
								<Button size="sm" onClick={handleInstall}>
									<Download />
									Install {state.release.version}
								</Button>
								<a
									href={state.release.releaseNotesUrl}
									target="_blank"
									rel="noopener noreferrer"
									className={buttonVariants({
										variant: "secondary",
										size: "sm",
									})}
								>
									<ExternalLink />
									Release notes
								</a>
							</div>
						</div>
					</SectionRow>
				);

			case "applying":
				return (
					<SectionRow>
						<div className="flex min-w-0 items-center gap-2">
							<LoaderCircle
								className="size-4 shrink-0 animate-spin text-link"
								aria-hidden
							/>
							<p className="text-dense text-muted-foreground">
								Installing Remit {state.target}. The restart screen has the
								details.
							</p>
						</div>
					</SectionRow>
				);

			case "succeeded":
				return (
					<>
						<Alert role="status" className="*:[svg]:text-success">
							<CircleCheck aria-hidden="true" />
							<AlertTitle>Updated to Remit {state.version}.</AlertTitle>
							<AlertDescription>
								You were on {state.previousVersion}.{" "}
								<a
									href={state.releaseNotesUrl}
									target="_blank"
									rel="noopener noreferrer"
								>
									See what changed
								</a>
								.
							</AlertDescription>
							<AlertAction>
								<Button
									size="icon-sm"
									variant="ghost"
									aria-label="Dismiss"
									onClick={onDismissResult}
								>
									<X />
								</Button>
							</AlertAction>
						</Alert>
						<SectionRow>
							<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
								<div className="flex min-w-0 items-center gap-2">
									<CircleCheck
										className="size-4 shrink-0 text-success"
										aria-hidden
									/>
									<p className="text-dense text-foreground">
										Remit {state.version} is running.
									</p>
								</div>
								<Button
									variant="secondary"
									size="sm"
									className="shrink-0"
									onClick={handleCheckAfterResult}
								>
									Check for updates
								</Button>
							</div>
						</SectionRow>
					</>
				);

			case "rolledBack":
				return (
					<SectionRow tone="danger">
						<div className="space-y-3">
							<div className="flex items-start gap-2">
								<TriangleAlert
									className="mt-0.5 size-4 shrink-0 text-destructive"
									aria-hidden
								/>
								<div className="min-w-0 space-y-1">
									<p className="text-dense font-semibold text-foreground">
										Remit {state.attemptedVersion} did not start. Remit reports
										that it put {state.version} back.
									</p>
									<p className="text-dense text-muted-foreground">
										You are running {state.version} again. A failed update can
										still have changed things on the way — the log below is the
										only account of what it got as far as doing.
									</p>
								</div>
							</div>
							<div className="space-y-1">
								<p className="text-xs text-faint">
									What Remit reported as the failure
								</p>
								<code className="block rounded-md tint [--c:var(--fabric-bad)] px-2 py-1 text-xs">
									{state.reason}
								</code>
							</div>
							<div className="space-y-1">
								<p className="text-xs text-faint">
									Read the full log before trying again:
								</p>
								<code className="block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
									{state.logsCommand}
								</code>
							</div>
							<div className="flex flex-wrap items-center gap-2">
								<Button variant="secondary" size="sm" onClick={handleInstall}>
									<RotateCcw />
									Try {state.attemptedVersion} again
								</Button>
								<Button variant="ghost" size="sm" onClick={onDismissResult}>
									Stay on {state.version}
								</Button>
							</div>
						</div>
					</SectionRow>
				);

			case "unreachable":
				return (
					<SectionRow tone="danger">
						<div className="space-y-2">
							<div className="flex items-start gap-2">
								<TriangleAlert
									className="mt-0.5 size-4 shrink-0 text-destructive"
									aria-hidden
								/>
								<div className="min-w-0 space-y-1">
									<p className="text-dense font-semibold text-foreground">
										Installing {state.attemptedVersion} left the server
										unreachable.
									</p>
									<p className="text-dense text-muted-foreground">
										Remit has answered again since, but nothing here can say
										what happened during the silence.
									</p>
								</div>
							</div>
							<code className="block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
								{state.logsCommand}
							</code>
							<div className="flex justify-end">
								<Button variant="ghost" size="sm" onClick={onDismissResult}>
									Dismiss
								</Button>
							</div>
						</div>
					</SectionRow>
				);

			case "rollbackFailed":
				return (
					<SectionRow tone="danger">
						<div className="space-y-3">
							<div className="flex items-start gap-2">
								<TriangleAlert
									className="mt-0.5 size-4 shrink-0 text-destructive"
									aria-hidden
								/>
								<div className="min-w-0 space-y-1">
									<p className="text-dense font-semibold text-foreground">
										Remit {state.attemptedVersion} did not start, and Remit
										could not put {state.previousVersion} back.
									</p>
									<p className="text-dense text-muted-foreground">
										This is the one outcome Remit cannot resolve on its own. The
										server is in a half-changed state and needs you at a shell.
										The log below is the only account of where it stopped.
									</p>
								</div>
							</div>
							<div className="space-y-1">
								<p className="text-xs text-faint">
									What Remit reported as the failure
								</p>
								<code className="block rounded-md tint [--c:var(--fabric-bad)] px-2 py-1 text-xs">
									{state.reason}
								</code>
							</div>
							<div className="space-y-1">
								<p className="text-xs text-faint">
									Read the full log on the server:
								</p>
								<code className="block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
									{state.logsCommand}
								</code>
							</div>
							<div className="flex justify-end">
								<Button variant="ghost" size="sm" onClick={onDismissResult}>
									Dismiss
								</Button>
							</div>
						</div>
					</SectionRow>
				);

			case "abandoned":
				return (
					<SectionRow tone="danger">
						<div className="space-y-3">
							<div className="flex items-start gap-2">
								<TriangleAlert
									className="mt-0.5 size-4 shrink-0 text-faint"
									aria-hidden
								/>
								<div className="min-w-0 space-y-1">
									<p className="text-dense font-semibold text-foreground">
										Remit {state.attemptedVersion} was not installed. Nothing
										changed.
									</p>
									<p className="text-dense text-muted-foreground">
										The update stopped before it altered anything. You are still
										running {state.version}.
									</p>
								</div>
							</div>
							<div className="space-y-1">
								<p className="text-xs text-faint">What Remit reported</p>
								<code className="block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
									{state.reason}
								</code>
							</div>
							<div className="space-y-1">
								<p className="text-xs text-faint">
									Read the full log before trying again:
								</p>
								<code className="block rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
									{state.logsCommand}
								</code>
							</div>
							<div className="flex flex-wrap items-center gap-2">
								<Button variant="secondary" size="sm" onClick={handleInstall}>
									<RotateCcw />
									Try {state.attemptedVersion} again
								</Button>
								<Button variant="ghost" size="sm" onClick={onDismissResult}>
									Stay on {state.version}
								</Button>
							</div>
						</div>
					</SectionRow>
				);

			default: {
				const exhaustive: never = state;
				return exhaustive;
			}
		}
	})();

	return (
		<section className="space-y-3">
			<header className="space-y-1">
				<h2 className="text-dense font-semibold text-foreground">Updates</h2>
				<p className="text-xs text-muted-foreground">
					This Remit runs on your own server, so it updates when you say so.
					Your mail lives at your provider and is never touched by an update.
				</p>
			</header>

			{body}

			{notice && (
				<p role="status" className="text-xs text-muted-foreground">
					{notice}
				</p>
			)}
		</section>
	);
}
