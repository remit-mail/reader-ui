import { ErrorState } from "@remit/ui";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { isUnauthenticated } from "../../lib/error-classifier";
import { reportFatalError } from "../../lib/fatal-error";
import { FatalErrorScreen } from "./FatalErrorOverlay";
import { SignedOutOverlay } from "./SignedOutOverlay";

/** The root route's error boundary. */
export const RootErrorComponent = ({
	error,
	reset,
	info,
}: ErrorComponentProps) => {
	// The query cache already escalated the 401: a retry stays on screen, and
	// the notice opens over it only when renewal failed.
	if (isUnauthenticated(error))
		return (
			<>
				<ErrorState
					title="Couldn't load this page"
					error={error}
					onRetry={reset}
				/>
				<SignedOutOverlay />
			</>
		);
	// Loader failures stay on the route; only a render crash takes over the screen.
	if (!info?.componentStack)
		return (
			<ErrorState
				title="Couldn't load this page"
				error={error}
				onRetry={reset}
			/>
		);
	const fatal = reportFatalError(error, {
		componentStack: info?.componentStack,
	});
	return <FatalErrorScreen fatal={fatal} />;
};
