import { useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "../lib/cn.js";
import { useKeyboardLift } from "../lib/use-keyboard-lift.js";
import { ButtonLink } from "./button-link.js";
import { type AlertSeverity, SeverityAlert } from "./failure-alert.js";
import { useFrontPlace } from "./notice-place.js";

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

/** A second tap on the cross comes within this time. */
const SECOND_TAP_MS = 400;

/**
 * The room of a notice stays empty for a moment after it goes. What moves back into
 * it, such as Discard under a short reply, is not there yet for a second tap.
 */
const keepRoom = (notice: HTMLElement) => {
	const room = document.createElement("div");
	room.style.height = `${notice.offsetHeight}px`;
	notice.before(room);
	setTimeout(() => room.remove(), SECOND_TAP_MS);
};

/**
 * The page-wide banner. It is for what went wrong: an action that worked shows in
 * the page itself. Banners never stack: one shows at a time and says how many wait
 * behind it.
 *
 * On a desktop it lies over the top of the page. A phone has no room to spare
 * there, so it sits in the `NoticePlace` of what lies on top, or at the foot of the
 * page around it, and above the keyboard while that is open. Either way nothing
 * moves when it comes or goes, and a failure raised from an open sheet or panel is
 * seen.
 */
export function PageBanner({ entries, onDismiss }: PageBannerProps) {
	const front = useFrontPlace(entries.length > 0);
	const [entry] = SEVERITIES.flatMap((kind) =>
		entries.filter(({ severity }) => severity === kind).reverse(),
	);
	const lift = useKeyboardLift();
	const card = useRef<HTMLDivElement>(null);
	if (!entry) return null;
	const { id, severity, title, detail, action, reportHref, onRetry } = entry;
	const waiting = entries.length - 1;
	const dismiss = () => {
		const notice = card.current?.closest("section");
		if (front && notice && waiting === 0) keepRoom(notice);
		onDismiss(id);
	};
	const retry =
		onRetry &&
		(() => {
			dismiss();
			onRetry();
		});
	const banner = (
		<section
			ref={lift}
			aria-label="Notifications"
			className={cn(
				"p-2 desktop:pointer-events-none desktop:fixed desktop:inset-x-0 desktop:top-0 desktop:z-[60] desktop:pt-[calc(0.5rem+env(safe-area-inset-top,0px))] desktop:pb-0",
				!front && "order-last pb-[max(0.5rem,env(safe-area-inset-bottom,0px))]",
			)}
		>
			<SeverityAlert
				ref={card}
				key={id}
				severity={severity}
				title={title}
				error={detail}
				onRetry={retry}
				retryLabel={entry.retryLabel ?? "Try again"}
				reportHref={severity === "error" ? reportHref : undefined}
				onDismiss={dismiss}
				className="pointer-events-auto mx-auto max-w-2xl shadow-lg"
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
	return front ? createPortal(banner, front) : banner;
}
