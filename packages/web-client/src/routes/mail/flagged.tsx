/**
 * /mail/flagged — the Flagged virtual mailbox, one of the four list layouts.
 *
 * A flat starred list across accounts; same slots as the unified inbox,
 * intelligence panel included. The reading pane is the `Outlet`, so what it
 * shows is whatever route matched below this one, and the open thread and the
 * message inside it are the segments there rather than a selection read out of
 * the query.
 */

import { FailureAlert } from "@remit/ui";
import {
	createFileRoute,
	type ErrorComponentProps,
	Outlet,
} from "@tanstack/react-router";
import { MailShell } from "../../components/layout/MailShell";
import { CollectionPane } from "../../components/mail/CollectionPane";
import { STARRED } from "../../lib/collection-criteria";
import { pageError } from "../../lib/lost-script";
import { flaggedSearchSchema } from "../../lib/mail-search";
import { useOpenThreadPath, useSearchMirror } from "../../routing";

const FlaggedError = ({ error }: ErrorComponentProps) => (
	<div className="h-full bg-background p-4">
		<FailureAlert
			className="max-w-3xl"
			title="Couldn't load your starred mail"
			error={pageError(error)}
			onRetry={() => window.location.reload()}
		/>
	</div>
);

function FlaggedLayout() {
	const thread = useOpenThreadPath();
	useSearchMirror({ to: "/mail/flagged" });

	return (
		<CollectionPane collection={STARRED} title="Starred" thread={thread}>
			<MailShell
				phone={<CollectionPane.Phone />}
				list={<CollectionPane.List />}
				reading={<Outlet />}
				intelligence={<CollectionPane.Intelligence />}
			/>
		</CollectionPane>
	);
}

export const Route = createFileRoute("/mail/flagged")({
	component: FlaggedLayout,
	validateSearch: flaggedSearchSchema,
	errorComponent: FlaggedError,
});
