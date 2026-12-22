import { API_PATHS } from "../api-paths.gen";
import { ROUTE_IDS } from "../route-ids.gen";
import { getRuntimeConfig } from "../runtime-config";

/**
 * What a public issue report may not carry, taken out of any text or address.
 * The issue tracker is public, so this names the page, endpoint or script and
 * drops who and what it was about.
 */

/** An id is 25 base36 characters. A correlation id is a UUID and stays. */
const ENTITY_ID = /(?<![0-9a-z])[0-9a-z]{25}(?![0-9a-z])/g;

/**
 * `@` may be percent-encoded, more than once. The scheme lookahead spares a
 * Firefox or Safari stack frame, which reads `render@https://host/index.js`,
 * and a domain needs a letter or four numbers, which spares `react@19.2.0`.
 */
const EMAIL =
	/(?:"[^"\n]{1,64}"|(?!['`])[^\s"<>()[\],;:\\@]{1,256})(?:@|%(?:25)*40)(?!blob:|[a-z][a-z\d+.-]*:\/\/)(?:(?=[\p{L}\p{N}%._-]*\p{L})[\p{L}\p{N}%._-]*[\p{L}\p{N}]|\d{1,3}(?:\.\d{1,3}){3}|\[(?:IPv6:)?[\da-f:.]+\])/giu;

const URL_IN_TEXT = /\b[a-z][a-z\d+.-]{0,20}:\/\/[^\s"<>`\\]+/gi;

/** A path standing on its own: `and/or` and `image/png` are neither. */
const PATH_IN_TEXT = /(?<![\w/.])\/(?=[\w%@{])[^\s"<>`\\]+/g;

/** The build's own files, with the line and column a stack frame adds. */
const APP_ASSET =
	/^(?:[a-z][a-z\d+.-]*:\/\/[^/?#@]*)?\/assets\/[\w.~$-]+\.(?:js|css|wasm)(?::\d+){0,2}$/i;

const PARTS = /^([a-z][a-z\d+.-]*:\/\/[^/?#]*)?([^?#]*)(\?[^#])?/i;

/** What the app requests outside the generated client. */
const OTHER_PATHS = [
	"/api/auth/get-session",
	"/api/auth/reset-password",
	"/api/auth/sign-in/email",
	"/api/auth/sign-out",
	"/api/auth/sign-up/email",
	"/api/auth/token",
	"/api/offline/downloads",
	"/content/$",
];

const segmentsOf = (path: string): string[] => path.split("/").filter(Boolean);

/** `$threadId`, `{-$outboxMessageId}`, `{messageId}` or a splat's bare `$`. */
const parameterName = (segment: string): string | undefined => {
	const name = /^(?:\{-?\$?(\w+)\}|\$(\w*))$/.exec(segment);
	return name ? name[1] || name[2] || "path" : undefined;
};

const isOptional = (segment: string): boolean =>
	segment === "$" || segment.startsWith("{-");

const matches = (template: readonly string[], path: readonly string[]) =>
	path.length <= template.length &&
	template.every((segment, at) =>
		path[at] === undefined
			? isOptional(segment)
			: parameterName(segment) !== undefined || segment === path[at],
	);

const literalCount = (template: readonly string[]): number =>
	template.filter((segment) => parameterName(segment) === undefined).length;

const templates = (): string[][] => {
	const api = new URL(getRuntimeConfig().apiUrl, "http://localhost").pathname;
	return [
		...ROUTE_IDS,
		...OTHER_PATHS,
		...[...API_PATHS, "/client-errors"].map((path) => `${api}/${path}`),
	].map(segmentsOf);
};

/**
 * The template a path belongs to. Only words from the app's own routes and
 * endpoints are written, never one from the path, so a token that looks like a
 * word cannot pass. A literal wins over a parameter, as it does in the router.
 */
const redactPath = (path: string): string => {
	const segments = segmentsOf(path);
	if (segments.length === 0) return path;
	const [template] = templates()
		.filter((candidate) => matches(candidate, segments))
		.sort((a, b) => literalCount(b) - literalCount(a));
	if (!template) return "/{path}";
	return template
		.slice(0, segments.length)
		.map((segment) => {
			const name = parameterName(segment);
			return name ? `/{${name}}` : `/${segment}`;
		})
		.join("");
};

/** One URL or path: the host and the route's template, and whether it had a query. */
export const redactAddress = (address: string): string => {
	const [, origin = "", path = "", query] = PARTS.exec(address) ?? [];
	const host = origin.replace(/\/\/.*@/, "//");
	return `${host}${redactPath(path)}${query ? "?{query}" : ""}`;
};

const redactAddressInText = (match: string): string => {
	const punctuation = /[)\]'.,;:!]*$/.exec(match)?.[0] ?? "";
	const address = match.slice(0, match.length - punctuation.length);
	const kept = APP_ASSET.test(address) ? address : redactAddress(address);
	return `${kept}${punctuation}`;
};

/**
 * Free text, such as an error message or a stack. An email address may hold a
 * `/`, so it goes before a bare path is looked for and after a URL is.
 */
export const redactText = (text: string): string =>
	text
		.replace(URL_IN_TEXT, redactAddressInText)
		.replace(EMAIL, "{email}")
		.replace(PATH_IN_TEXT, redactAddressInText)
		.replace(ENTITY_ID, "{id}");
