/**
 * `/mail` has no view of its own: the unified inbox is a list like any other
 * and lives at its own path, so every link into the mail app that names no list
 * lands here and is sent on to the unified inbox carrying whatever it arrived
 * with.
 */
import { createFileRoute, redirect } from "@tanstack/react-router";
import { mailIndexSearchSchema } from "../../lib/mail-search";

export const Route = createFileRoute("/mail/")({
	validateSearch: mailIndexSearchSchema,
	beforeLoad: ({ search, location }) => {
		throw redirect({
			to: "/mail/inbox",
			search,
			hash: location.hash,
			replace: true,
		});
	},
});
