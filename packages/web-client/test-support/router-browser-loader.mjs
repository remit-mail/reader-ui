// Selects the router's public `browser` build. Under Node it resolves to its
// server build, which cannot draw in a DOM.
export const resolve = (specifier, context, nextResolve) =>
	nextResolve(
		specifier,
		specifier === "@tanstack/router-core/isServer"
			? { ...context, conditions: ["browser", ...context.conditions] }
			: context,
	);
