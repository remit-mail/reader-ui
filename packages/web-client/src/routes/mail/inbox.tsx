/**
 * /mail/inbox — the unified inbox, the list the app opens on: the inbox mail of
 * every account that is not muted, newest first.
 *
 * The route mounts the list and the shell around it, and the reading pane is
 * the `Outlet`, so what the pane shows is whatever route is matched under this
 * one rather than a decision made somewhere above. The open thread and the
 * message inside it are the segments below, which is why nothing here reads a
 * selection out of the query.
 */
import { ErrorState } from "@remit/ui";
import {
	createFileRoute,
	type ErrorComponentProps,
	Outlet,
} from "@tanstack/react-router";
import { MailShell } from "../../components/layout/MailShell";
import { CollectionPane } from "../../components/mail/CollectionPane";
import { UNIFIED_INBOX } from "../../lib/collection-criteria";
import { inboxSearchSchema } from "../../lib/mail-search";
import { useOpenThreadPath, useSearchMirror } from "../../routing";

const InboxError = ({ error, reset }: ErrorComponentProps) => (
	<div className="flex h-full items-center justify-center bg-background p-4">
		<ErrorState
			title="Couldn't load your unified inbox"
			error={error}
			onRetry={reset}
		/>
	</div>
);

function InboxLayout() {
	const thread = useOpenThreadPath();
	useSearchMirror({ to: "/mail/inbox" });

	return (
		<CollectionPane
			collection={UNIFIED_INBOX}
			title="Unified inbox"
			thread={thread}
		>
			<MailShell
				phone={<CollectionPane.Phone />}
				list={<CollectionPane.List />}
				reading={<Outlet />}
				intelligence={<CollectionPane.Intelligence />}
				hasThread={Boolean(thread)}
			/>
		</CollectionPane>
	);
}

export const Route = createFileRoute("/mail/inbox")({
	component: InboxLayout,
	validateSearch: inboxSearchSchema,
	errorComponent: InboxError,
});
