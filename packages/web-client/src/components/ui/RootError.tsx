import { ButtonLink, FailureAlert } from "@remit/ui";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { pageError } from "../../lib/lost-script";
import { SAFE_ROUTE } from "./FatalErrorOverlay";

/**
 * The root route's error boundary. Both ways out load the document again: a
 * script that did not arrive stays lost for as long as this one lives.
 */
export const RootErrorComponent = ({ error }: ErrorComponentProps) => (
	<FailureAlert
		title="Couldn't load this page"
		error={pageError(error)}
		onRetry={() => window.location.reload()}
	>
		<ButtonLink
			size="sm"
			variant="secondary"
			className="min-h-11 desktop:min-h-7"
			href={SAFE_ROUTE}
		>
			Go to inbox
		</ButtonLink>
	</FailureAlert>
);
