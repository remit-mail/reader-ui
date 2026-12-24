/**
 * What the router expects of a browser, for a suite that has to see what a
 * navigation renders. The router reads it as it loads, so import this before
 * anything else.
 */

Object.assign(globalThis, {
	// The router reads `self` at construction, and scrolls to the top after a
	// navigation; the shared jsdom globals carry neither.
	self: globalThis,
	scrollTo: () => {},
});
