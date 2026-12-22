import { Info, TriangleAlert, X } from "../icons.js";
import { ButtonLink } from "./button-link.js";
import { FailureAlert } from "./failure-alert.js";
import {
	Alert,
	AlertAction,
	AlertDescription,
	AlertTitle,
} from "./ui/alert.js";
import { Button } from "./ui/button.js";

export type PageBannerSeverity = "error" | "warning" | "info";

/** The caller's own way out of the banner. */
export type PageBannerAction =
	| { kind: "link"; label: string; href: string }
	| { kind: "button"; label: string; onClick: () => void };

export interface PageBannerEntry {
	id: string;
	severity: PageBannerSeverity;
	title: string;
	detail?: string;
	action?: PageBannerAction;
	/** A prefilled issue to file about an error. */
	reportHref?: string;
	onRetry?: () => void;
}

export interface PageBannerProps {
	/** Oldest first. The newest shows; dismissing it shows the one before. */
	entries: PageBannerEntry[];
	onDismiss: (id: string) => void;
}

function BannerAction({ action }: { action: PageBannerAction }) {
	if (action.kind === "button")
		return (
			<Button size="sm" variant="secondary" onClick={action.onClick}>
				{action.label}
			</Button>
		);
	return (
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
	);
}

const NOTICES = {
	warning: { icon: TriangleAlert, label: "warning" },
	info: { icon: Info, label: "information" },
} as const;

interface BannerProps {
	entry: PageBannerEntry;
	onRetry?: () => void;
	onDismiss: () => void;
}

function Notice({
	severity,
	entry: { title, detail, action },
	onRetry,
	onDismiss,
}: BannerProps & { severity: keyof typeof NOTICES }) {
	const { icon: Icon, label } = NOTICES[severity];
	return (
		<Alert
			role="status"
			className={severity === "warning" ? "*:[svg]:text-warning" : undefined}
		>
			<Icon aria-hidden="true" />
			<AlertTitle className="min-w-0 wrap-anywhere">{title}</AlertTitle>
			{(detail || onRetry || action) && (
				<AlertDescription className="min-w-0 wrap-anywhere">
					{detail && <div>{detail}</div>}
					{(onRetry || action) && (
						<div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
							{onRetry && (
								<Button size="sm" variant="secondary" onClick={onRetry}>
									Try again
								</Button>
							)}
							{action && <BannerAction action={action} />}
						</div>
					)}
				</AlertDescription>
			)}
			<AlertAction>
				<Button
					size="icon-sm"
					variant="ghost"
					aria-label={`Dismiss ${label}`}
					onClick={onDismiss}
				>
					<X />
				</Button>
			</AlertAction>
		</Alert>
	);
}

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
	const { id, severity, title, detail, action, reportHref, onRetry } = entry;
	const waiting = entries.length - 1;
	const dismiss = () => onDismiss(id);
	const retry =
		onRetry &&
		(() => {
			dismiss();
			onRetry();
		});
	return (
		<section
			aria-label="Notifications"
			className="pointer-events-auto relative z-[60] -mb-[env(safe-area-inset-top,0px)] shrink-0 bg-background px-2 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-2"
		>
			{severity === "error" ? (
				<FailureAlert
					key={id}
					title={title}
					error={detail}
					onRetry={retry}
					retryLabel="Try again"
					reportHref={reportHref}
					onDismiss={dismiss}
				>
					{action && <BannerAction action={action} />}
				</FailureAlert>
			) : (
				<Notice
					key={id}
					severity={severity}
					entry={entry}
					onRetry={retry}
					onDismiss={dismiss}
				/>
			)}
			{waiting > 0 && (
				<p className="px-2 pt-1 text-xs text-muted-foreground">
					{waiting} more after this one
				</p>
			)}
		</section>
	);
}
