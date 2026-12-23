/**
 * /mail/label/$labelId — one label across every account, a flat list of the
 * label's folder in each of them.
 *
 * The same layout as Starred: list, reading pane and intelligence panel, with
 * the open thread and the message inside it as the segments below.
 */
import { createFileRoute, Outlet } from "@tanstack/react-router";
import { useMemo } from "react";
import { MailShell } from "../../../components/layout/MailShell";
import { CollectionPane } from "../../../components/mail/CollectionPane";
import { collectionThreadsOptions } from "../../../hooks/useCollectionThreads";
import { useSidebar } from "../../../hooks/useSidebar";
import type { ThreadCollection } from "../../../lib/collection-criteria";
import { labelSearchSchema } from "../../../lib/mail-search";
import { useOpenThreadPath, useSearchMirror } from "../../../routing";

function LabelLayout() {
	const { labelId } = Route.useParams();
	const thread = useOpenThreadPath();
	const { labels } = useSidebar();
	const name = labels.find((label) => label.labelId === labelId)?.name ?? "";
	useSearchMirror({ to: "/mail/label/$labelId", params: { labelId } });
	const collection = useMemo<ThreadCollection>(() => ({ labelId }), [labelId]);

	return (
		<CollectionPane collection={collection} title={name} thread={thread}>
			<MailShell
				phone={<CollectionPane.Phone />}
				list={<CollectionPane.List />}
				reading={<Outlet />}
				intelligence={<CollectionPane.Intelligence />}
			/>
		</CollectionPane>
	);
}

export const Route = createFileRoute("/mail/label/$labelId")({
	// Ahead of the sidebar, as on the unified inbox. A list that is there already
	// is left to the pane.
	loader: ({ context: { queryClient }, params, location, preload }) => {
		if (preload || "q" in location.search) return;
		void queryClient.prefetchInfiniteQuery({
			...collectionThreadsOptions({ labelId: params.labelId }),
			staleTime: Infinity,
		});
	},
	component: LabelLayout,
	validateSearch: labelSearchSchema,
});
