import { Dialog } from "@base-ui/react/dialog";
import { type ReactNode, useRef } from "react";
import { Check, LoaderCircle, OctagonAlert } from "../icons.js";
import { cn } from "../lib/cn.js";
import { useOverlayScope } from "../lib/overlay-scope.js";
import {
	type UpdatePhase,
	updatePhaseLabel,
	updateWaitNote,
} from "./self-update.js";
import { Button } from "./ui/button.js";

const phaseOrder: UpdatePhase[] = ["preparing", "restarting", "reconnecting"];

/**
 * Fills the window over a page whose server is gone. It holds the focus, and
 * every shortcut stays off the page behind it: there is no way out but its own
 * controls.
 */
function UpdateScreen({
	role = "dialog",
	children,
}: {
	role?: "dialog" | "alertdialog";
	children: ReactNode;
}) {
	const popup = useRef<HTMLDivElement>(null);
	useOverlayScope({ id: "self-update", open: true });
	return (
		<Dialog.Root open modal="trap-focus" disablePointerDismissal>
			<Dialog.Portal>
				<Dialog.Popup
					ref={popup}
					role={role}
					aria-modal="true"
					initialFocus={popup}
					className="fixed inset-0 z-50 flex flex-col items-start gap-6 overflow-y-auto bg-background p-6 text-foreground outline-none desktop:p-12"
				>
					{children}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
}

export interface SelfUpdateProgressOverlayProps {
	target: string;
	phase: UpdatePhase;
	elapsedSeconds: number;
}

/**
 * Applying an update takes the server away, so the app genuinely cannot be
 * used while it runs. Blocking here is the honest state — a background spinner
 * over a dead mailbox would let a broken system look healthy.
 */
export function SelfUpdateProgressOverlay({
	target,
	phase,
	elapsedSeconds,
}: SelfUpdateProgressOverlayProps) {
	const activeIndex = phaseOrder.indexOf(phase);

	return (
		<UpdateScreen>
			<div className="max-w-md space-y-2">
				<Dialog.Title className="text-lg font-semibold">
					Installing Remit {target}
				</Dialog.Title>
				<p className="text-dense text-muted-foreground">
					Remit is restarting, so this page has no server to talk to for a
					moment. Leave this open — it reconnects on its own.
				</p>
			</div>

			<ol className="w-full max-w-sm space-y-2">
				{phaseOrder.map((step, index) => {
					const done = index < activeIndex;
					const active = index === activeIndex;
					return (
						<li
							key={step}
							className={cn(
								"flex items-center gap-3 rounded-md border px-3 py-2 text-dense",
								active
									? "border-input bg-card text-foreground"
									: "border-border bg-muted text-faint",
							)}
						>
							{done ? (
								<Check className="size-4 shrink-0 text-success" aria-hidden />
							) : active ? (
								<LoaderCircle
									className="size-4 shrink-0 animate-spin text-link"
									aria-hidden
								/>
							) : (
								<span className="size-4 shrink-0 rounded-full border border-input" />
							)}
							{updatePhaseLabel(step)}
						</li>
					);
				})}
			</ol>

			<p aria-live="polite" className="max-w-md text-xs text-faint">
				<span className="sr-only">{`${updatePhaseLabel(phase)}. `}</span>
				{updateWaitNote(elapsedSeconds)}
			</p>
		</UpdateScreen>
	);
}

export interface SelfUpdateUnreachableScreenProps {
	attemptedVersion: string;
	previousVersion: string;
	elapsedSeconds: number;
	logsCommand: string;
	onRetryConnection: () => void;
}

/**
 * The server never came back. The client cannot tell whether the rollback ran,
 * so it must not claim that it did — it says what it knows, what it does not,
 * and where to look on the machine that is still running.
 */
export function SelfUpdateUnreachableScreen({
	attemptedVersion,
	previousVersion,
	elapsedSeconds,
	logsCommand,
	onRetryConnection,
}: SelfUpdateUnreachableScreenProps) {
	const minutes = Math.max(1, Math.round(elapsedSeconds / 60));

	return (
		<UpdateScreen role="alertdialog">
			<OctagonAlert className="size-12 shrink-0 text-destructive" aria-hidden />
			<div className="max-w-lg space-y-3">
				<Dialog.Title className="text-lg font-semibold">
					Remit has not answered since the restart
				</Dialog.Title>
				<p className="text-dense text-muted-foreground">
					Installing {attemptedVersion} started {minutes} minute
					{minutes === 1 ? "" : "s"} ago and the server has been silent since.
					Your mail is safe at your provider — it was never part of the update.
				</p>
				<p className="text-dense text-muted-foreground">
					Remit rolls back to {previousVersion} on its own when the new version
					fails to start, but this page cannot confirm that from here. Check the
					server directly:
				</p>
				<code className="block rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
					{logsCommand}
				</code>
			</div>
			<div className="flex flex-wrap gap-2">
				<Button size="sm" onClick={onRetryConnection}>
					Try connecting again
				</Button>
			</div>
		</UpdateScreen>
	);
}
