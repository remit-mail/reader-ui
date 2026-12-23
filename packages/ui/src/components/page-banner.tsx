import { ButtonLink } from "./button-link.js";
import { type AlertSeverity, SeverityAlert } from "./failure-alert.js";
import { Button } from "./ui/button.js";

export type PageBannerSeverity = AlertSeverity;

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
	/** The person closed the banner, rather than trying again. */
	onDismiss?: () => void;
}

export interface PageBannerProps {
	/**
	 * Oldest first. Errors show before warnings, and warnings before notes. Of one
	 * severity the newest shows first.
	 */
	entries: PageBannerEntry[];
	onDismiss: (id: string) => void;
}

/** Most urgent first. */
export const PAGE_BANNER_SEVERITIES: readonly PageBannerSeverity[] = [
	"error",
	"warning",
	"info",
];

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

/**
 * The page-wide banner, in the flow above the page it belongs to. Banners never
 * stack: one shows at a time and says how many wait behind it.
 *
 * It layers over an open sheet or panel, so a failure raised from one is seen.
 * The page below pads its own top for the notch, and the banner already did, so
 * the negative margin tucks that padding under the banner.
 */
export function PageBanner({ entries, onDismiss }: PageBannerProps) {
	const [entry] = PAGE_BANNER_SEVERITIES.flatMap((kind) =>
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
			className="pointer-events-auto relative z-[60] -mb-[env(safe-area-inset-top,0px)] shrink-0 bg-background px-2 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-2"
		>
			<SeverityAlert
				key={id}
				severity={severity}
				title={title}
				error={detail}
				onRetry={retry}
				retryLabel="Try again"
				reportHref={severity === "error" ? reportHref : undefined}
				onDismiss={() => {
					dismiss();
					entry.onDismiss?.();
				}}
			>
				{action && <BannerAction action={action} />}
			</SeverityAlert>
			{waiting > 0 && (
				<p className="px-2 pt-1 text-xs text-muted-foreground">
					{waiting} more after this one
				</p>
			)}
		</section>
	);
}
