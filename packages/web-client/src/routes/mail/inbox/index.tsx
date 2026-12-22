/**
 * The unified inbox's reading pane. It is a route because the pane belongs to
 * the list it was opened from; the thread and message segments arrive under it.
 */
import { createFileRoute } from "@tanstack/react-router";
import { CollectionPane } from "../../../components/mail/CollectionPane";

function InboxReadingPane() {
	return <CollectionPane.Reading />;
}

export const Route = createFileRoute("/mail/inbox/")({
	component: InboxReadingPane,
});
