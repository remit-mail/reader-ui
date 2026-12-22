import { CircleAlert, Info, TriangleAlert, X } from "../icons.js";
import { ButtonLink } from "./button-link.js";
import {
	Alert,
	AlertAction,
	AlertDescription,
	AlertTitle,
} from "./ui/alert.js";
import { Button } from "./ui/button.js";

export type PageBannerSeverity = "error" | "warning" | "info";

/**
 * A way out of the banner. A failure the user cannot act on is still theirs to
 * report, and a link they have to assemble themselves is one nobody follows.
 */
export type PageBannerAction =
	| { kind: "link"; label: string; href: string }
	| { kind: "button"; label: string; onClick: () => void };

export interface PageBannerEntry {
	id: string;
	severity: PageBannerSeverity;
	title: string;
	detail?: string;
	action?: PageBannerAction;
	onRetry?: () => void;
	createdAt: number;
}

export interface PageBannerProps {
	/** Oldest first. The newest shows; dismissing it shows the one before. */
	entries: PageBannerEntry[];
	onDismiss: (id: string) => void;
}

const SEVERITIES = {
	error: { icon: CircleAlert, label: "error" },
	warning: { icon: TriangleAlert, label: "warning" },
	info: { icon: Info, label: "information" },
} as const;

/**
 * The page-wide banner, in the flow above the page it belongs to. Banners never
 * stack: one shows at a time and says how many wait behind it.
 *
 * It layers over an open sheet or panel, so a failure raised from one is seen.
 * The page below pads its own top for the notch, and the banner already did, so
 * the negative margin tucks that padding under the banner.
 */
export function PageBanner({ entries, onDismiss }: PageBannerProps) {
	const entry = entries.at(-1);
	if (!entry) return null;
	const { id, severity, title, detail, action, onRetry } = entry;
	const { icon: Icon, label } = SEVERITIES[severity];
	const waiting = entries.length - 1;
	return (
		<section
			aria-label="Notifications"
			className="pointer-events-auto relative z-[60] -mb-[env(safe-area-inset-top,0px)] shrink-0 bg-background px-2 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-2"
		>
			<Alert
				key={id}
				variant={severity === "error" ? "destructive" : "default"}
				role={severity === "error" ? "alert" : "status"}
				className={severity === "warning" ? "*:[svg]:text-warning" : undefined}
			>
				<Icon aria-hidden="true" />
				<AlertTitle className="min-w-0 wrap-anywhere">{title}</AlertTitle>
				{(detail || onRetry || action || waiting > 0) && (
					<AlertDescription className="min-w-0 wrap-anywhere">
						{detail && <div>{detail}</div>}
						{(onRetry || action || waiting > 0) && (
							<div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
								{onRetry && (
									<Button
										size="sm"
										variant="secondary"
										onClick={() => {
											onDismiss(id);
											onRetry();
										}}
									>
										Try again
									</Button>
								)}
								{action?.kind === "button" && (
									<Button
										size="sm"
										variant="secondary"
										onClick={action.onClick}
									>
										{action.label}
									</Button>
								)}
								{action?.kind === "link" && (
									<ButtonLink
										size="sm"
										variant="link"
										className="px-0 text-current"
										href={action.href}
										target="_blank"
										rel="noopener noreferrer"
									>
										{action.label}
									</ButtonLink>
								)}
								{waiting > 0 && (
									<span className="text-xs text-muted-foreground">
										{waiting} more after this one
									</span>
								)}
							</div>
						)}
					</AlertDescription>
				)}
				<AlertAction>
					<Button
						size="icon-sm"
						variant="ghost"
						aria-label={`Dismiss ${label}`}
						onClick={() => onDismiss(id)}
					>
						<X />
					</Button>
				</AlertAction>
			</Alert>
		</section>
	);
}
