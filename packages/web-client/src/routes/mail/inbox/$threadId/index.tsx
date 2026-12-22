/**
 * The thread with no message named. The pane opens on the newest message, the
 * same as for a thread whose row the reader never pointed at.
 */
import { createFileRoute } from "@tanstack/react-router";
import { CollectionPane } from "../../../../components/mail/CollectionPane";

function InboxThreadPane() {
	return <CollectionPane.Reading />;
}

export const Route = createFileRoute("/mail/inbox/$threadId/")({
	component: InboxThreadPane,
});
