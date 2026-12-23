import { ButtonLink } from "./button-link.js";
import { type AlertSeverity, SeverityAlert } from "./failure-alert.js";

export type PageBannerSeverity = AlertSeverity;

/** The caller's own way out of the banner. */
export interface PageBannerAction {
	kind: "link";
	label: string;
	href: string;
}

export interface PageBannerEntry {
	id: string;
	severity: PageBannerSeverity;
	title: string;
	detail?: string;
	action?: PageBannerAction;
	/** A prefilled issue to file about an error. */
	reportHref?: string;
	onRetry?: () => void;
	/** "Try again" unless the way forward is something else. */
	retryLabel?: string;
}

export interface PageBannerProps {
	/**
	 * Oldest first. Errors show before warnings. Of one severity the newest shows
	 * first.
	 */
	entries: PageBannerEntry[];
	onDismiss: (id: string) => void;
}

/** Most urgent first. */
const SEVERITIES: readonly PageBannerSeverity[] = ["error", "warning"];

/**
 * The page-wide banner, over the top of the page, so nothing below it moves when
 * it comes or goes. It is for what went wrong: an action that worked shows in the
 * page itself. Banners never stack: one shows at a time and says how many wait
 * behind it.
 *
 * It layers over an open sheet or panel, so a failure raised from one is seen.
 */
export function PageBanner({ entries, onDismiss }: PageBannerProps) {
	const [entry] = SEVERITIES.flatMap((kind) =>
		entries.filter(({ severity }) => severity === kind).reverse(),
	);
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
			className="pointer-events-none fixed inset-x-0 top-0 z-[60] px-2 pt-[calc(0.5rem+env(safe-area-inset-top,0px))]"
		>
			<SeverityAlert
				key={id}
				severity={severity}
				title={title}
				error={detail}
				onRetry={retry}
				retryLabel={entry.retryLabel ?? "Try again"}
				reportHref={severity === "error" ? reportHref : undefined}
				onDismiss={dismiss}
				className="pointer-events-auto mx-auto max-w-2xl shadow-lift"
			>
				{(action || waiting > 0) && (
					<>
						{action && (
							<ButtonLink
								size="sm"
								variant="link"
								className="min-h-11 px-0 text-current desktop:min-h-7"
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
					</>
				)}
			</SeverityAlert>
		</section>
	);
}
