/**
 * The application's only navigation link. The router's own `to` / `params` /
 * `search` inference comes with it, so a route that does not exist or a param
 * set that does not match it fails to compile instead of rendering a blank pane.
 *
 * It drops the fragment, as every navigation does: going somewhere is what puts
 * an open panel away.
 */
export { Link as NavLink } from "@tanstack/react-router";

/** A link inside a sentence or a heading's row. */
export const inlineLink =
	"rounded-md text-primary underline-offset-2 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring";
