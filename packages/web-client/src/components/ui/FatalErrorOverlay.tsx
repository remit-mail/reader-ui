import { Button, ButtonLink, useOverlayScope } from "@remit/ui";
import { OctagonAlert } from "@remit/ui/icons";
import { useEffect, useState } from "react";
import {
	type BugReportSeed,
	buildBugReportContext,
	buildBugReportDetails,
	buildGitHubIssueUrl,
} from "../../lib/bug-report";
import {
	type FatalError,
	getCurrentFatalError,
	subscribeFatalError,
} from "../../lib/fatal-error";

/**
 * Safe route to escape a deterministically-crashing page. It names no list, so
 * it redirects on to the unified inbox.
 */
const SAFE_ROUTE = "/mail";

/** The full-screen boundary for render crashes. Request failures stay inline. */
export const FatalErrorOverlay = () => {
	const [fatal, setFatal] = useState<FatalError | null>(() =>
		getCurrentFatalError(),
	);

	useEffect(() => subscribeFatalError(setFatal), []);

	if (!fatal) return null;

	return <FatalErrorScreen fatal={fatal} />;
};

interface FatalErrorScreenProps {
	fatal: FatalError;
}

const seedFromFatal = (fatal: FatalError): BugReportSeed => ({
	errorMessage: fatal.message,
	stack: fatal.stack,
	componentStack: fatal.componentStack,
});

/**
 * Presentational screen — exported so it can be rendered directly in tests and
 * by the route-level error boundary without going through the subscription.
 */
export const FatalErrorScreen = ({ fatal }: FatalErrorScreenProps) => {
	// Nothing under it is in a state to act, and there is no dismissal to offer:
	// the screen's own controls are the only way out.
	useOverlayScope({ id: "fatal-error", open: true });
	const [copied, setCopied] = useState(false);

	const handleReportBug = () => {
		const url = buildGitHubIssueUrl(
			buildBugReportContext(seedFromFatal(fatal)),
		);
		window.open(url, "_blank", "noopener,noreferrer");
	};

	const handleCopyDetails = async () => {
		const details = buildBugReportDetails(
			buildBugReportContext(seedFromFatal(fatal)),
		);
		await navigator.clipboard.writeText(details);
		setCopied(true);
		window.setTimeout(() => setCopied(false), 2000);
	};

	const description =
		"Something went wrong and this page can't recover. Go to your inbox, or report a bug so we can fix it.";

	return (
		<div
			role="alert"
			aria-live="assertive"
			data-testid="fatal-error-overlay"
			className="fixed inset-0 z-[1000] flex flex-col items-start gap-6 overflow-y-auto bg-destructive p-6 text-primary-foreground desktop:p-12"
		>
			<OctagonAlert className="size-16 shrink-0" aria-hidden="true" />
			<div className="max-w-lg space-y-3">
				<h1 className="text-2xl font-heading">Something broke</h1>
				<p className="text-sm">{description}</p>
				<p className="break-words font-mono text-dense">{fatal.message}</p>
				<p className="font-mono text-xs">Reference: {fatal.correlationId}</p>
			</div>
			<div className="flex flex-wrap gap-3">
				<ButtonLink variant="secondary" className="h-11 px-5" href={SAFE_ROUTE}>
					Go to inbox
				</ButtonLink>
				<Button
					variant="ghost"
					className="h-11 border-current px-5"
					onClick={handleReportBug}
				>
					Report a bug
				</Button>
				<Button
					variant="ghost"
					className="h-11 border-current px-5"
					onClick={handleCopyDetails}
				>
					{copied ? "Copied" : "Copy full details"}
				</Button>
			</div>
		</div>
	);
};
