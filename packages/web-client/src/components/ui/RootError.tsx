import { ErrorState } from "@remit/ui";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { isUnauthenticated } from "../../lib/error-classifier";
import { reportFatalError } from "../../lib/fatal-error";
import { FatalErrorScreen } from "./FatalErrorOverlay";

/** The root route's error boundary. */
export const RootErrorComponent = ({
	error,
	reset,
	info,
}: ErrorComponentProps) => {
	if (isUnauthenticated(error) || !info?.componentStack)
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
