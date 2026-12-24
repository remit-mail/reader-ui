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

import { FailureAlert } from "@remit/ui";
import {
	createFileRoute,
	type ErrorComponentProps,
	Outlet,
} from "@tanstack/react-router";
import { MailShell } from "../../components/layout/MailShell";
import { CollectionPane } from "../../components/mail/CollectionPane";
import { collectionThreadsOptions } from "../../hooks/useCollectionThreads";
import { UNIFIED_INBOX } from "../../lib/collection-criteria";
import { pageError } from "../../lib/lost-script";
import { inboxSearchSchema } from "../../lib/mail-search";
import { useOpenThreadPath, useSearchMirror } from "../../routing";

const InboxError = ({ error }: ErrorComponentProps) => (
	<div className="h-full bg-background p-4">
		<FailureAlert
			className="max-w-3xl"
			title="Couldn't load your unified inbox"
			error={pageError(error)}
			onRetry={() => window.location.reload()}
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
			/>
		</CollectionPane>
	);
}

export const Route = createFileRoute("/mail/inbox")({
	// Ask for the first rows while the list's code loads, ahead of the counts the
	// mounted list asks for: the server answers one request at a time. The rows
	// stay for as long as the tab does, so coming back shows them at once.
	loader: ({ context: { queryClient }, location, preload }) => {
		if (preload || "q" in location.search) return;
		void queryClient.prefetchInfiniteQuery({
			...collectionThreadsOptions(UNIFIED_INBOX),
			staleTime: Infinity,
			gcTime: Infinity,
		});
	},
	component: InboxLayout,
	validateSearch: inboxSearchSchema,
	errorComponent: InboxError,
});
