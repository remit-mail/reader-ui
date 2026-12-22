// biome-ignore-all lint/style/useFilenamingConvention: the router spells a route that takes the rest of the path `$`.
/**
 * An old link to the daily brief, or to anything it had open. The unified inbox
 * took its place and opens the same thing at the same address below it.
 */
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/mail/brief/$")({
	beforeLoad: ({ location }) => {
		throw redirect({
			href: location.href.replace("/mail/brief", "/mail/inbox"),
			replace: true,
		});
	},
});
