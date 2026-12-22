/**
 * The router as a browser runs it, for a suite that has to see what a
 * navigation renders. Under Node the router resolves to its server build, which
 * reads the route once and renders nothing when the address moves; the server
 * build stands down when `NODE_ENV` is `test`.
 *
 * The router reads it as it loads, so import this before anything else.
 */

process.env.NODE_ENV = "test";

Object.assign(globalThis, {
	// The router reads `self` at construction, and scrolls to the top after a
	// navigation; the shared jsdom globals carry neither.
	self: globalThis,
	scrollTo: () => {},
});
