import { CircleAlert, Info, TriangleAlert, X } from "../icons.js";
import { cn } from "../lib/cn.js";
import { Button } from "./button.js";

export type ErrorBannerSeverity = "error" | "warning" | "info";

/**
 * A way out of the banner. A failure the user cannot act on is still theirs to
 * report, and a link they have to assemble themselves is one nobody follows.
 */
export type ErrorBannerAction =
	| { kind: "link"; label: string; href: string }
	| { kind: "button"; label: string; onClick: () => void };

export interface ErrorBannerEntry {
	id: string;
	severity: ErrorBannerSeverity;
	title: string;
	detail?: string;
	action?: ErrorBannerAction;
	onRetry?: () => void;
	createdAt: number;
}

interface ErrorBannerProps {
	id: string;
	severity: ErrorBannerSeverity;
	title: string;
	detail?: string;
	action?: ErrorBannerAction;
	onRetry?: () => void;
	onDismiss: (id: string) => void;
}

const SEVERITY_STYLES: Record<
	ErrorBannerSeverity,
	{ container: string; icon: string; title: string }
> = {
	error: {
		container: "border-destructive/50 tint [--c:var(--fabric-bad)]",
		icon: "text-destructive",
		title: "text-destructive",
	},
	warning: {
		container: "border-warning/50 tint [--c:var(--fabric-warn)]",
		icon: "text-warning",
		title: "text-warning",
	},
	info: {
		container: "border-link/50 tint [--c:var(--fabric-accent)]",
		icon: "text-link",
		title: "text-link",
	},
};

const SEVERITY_ICONS: Record<
	ErrorBannerSeverity,
	typeof CircleAlert | typeof TriangleAlert | typeof Info
> = {
	error: CircleAlert,
	warning: TriangleAlert,
	info: Info,
};

const SEVERITY_LABEL: Record<ErrorBannerSeverity, string> = {
	error: "Error",
	warning: "Warning",
	info: "Information",
};

export const ErrorBanner = ({
	id,
	severity,
	title,
	detail,
	action,
	onRetry,
	onDismiss,
}: ErrorBannerProps) => {
	const styles = SEVERITY_STYLES[severity];
	const Icon = SEVERITY_ICONS[severity];

	return (
		<div
			role={severity === "error" ? "alert" : "status"}
			aria-live={severity === "error" ? "assertive" : "polite"}
			className={cn(
				// Opaque, not translucent: a banner overlaps the toolbar and the
				// message list, and see-through text on top of see-through text is
				// unreadable (issue #55).
				"pointer-events-auto flex items-start gap-3 rounded-md border bg-background px-3 py-2 shadow-lg",
				styles.container,
			)}
		>
			<Icon
				className={cn("size-5 shrink-0 mt-0.5", styles.icon)}
				aria-hidden="true"
			/>
			<div className="flex-1 min-w-0">
				<p className={cn("text-dense font-medium", styles.title)}>{title}</p>
				{detail && (
					<p className="mt-0.5 text-xs text-muted-foreground break-words">
						{detail}
					</p>
				)}
				{(onRetry || action) && (
					<div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
						{onRetry && (
							<Button
								variant="secondary"
								size="sm"
								onClick={() => {
									onDismiss(id);
									onRetry();
								}}
							>
								Try again
							</Button>
						)}
						{action?.kind === "button" ? (
							<Button variant="secondary" size="sm" onClick={action.onClick}>
								{action.label}
							</Button>
						) : (
							action && (
								<a
									href={action.href}
									target="_blank"
									rel="noopener noreferrer"
									className="inline-flex min-h-11 items-center text-xs font-medium text-link underline underline-offset-2"
								>
									{action.label}
								</a>
							)
						)}
					</div>
				)}
			</div>
			<button
				type="button"
				onClick={() => onDismiss(id)}
				className="-m-2.5 shrink-0 rounded-md p-3.5 text-muted-foreground hover:bg-popover hover:text-foreground transition-colors"
				aria-label={`Dismiss ${SEVERITY_LABEL[severity].toLowerCase()}`}
			>
				<X className="size-4" aria-hidden="true" />
			</button>
		</div>
	);
};
