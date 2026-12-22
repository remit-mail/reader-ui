// Selects the router's public `browser` build. Under Node it resolves to its
// server build, which draws one route and ignores every navigation.
export const resolve = (specifier, context, nextResolve) =>
	nextResolve(
		specifier,
		specifier === "@tanstack/router-core/isServer"
			? { ...context, conditions: ["browser", ...context.conditions] }
			: context,
	);
