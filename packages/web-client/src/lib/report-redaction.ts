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

/** The rest of a word: what follows a match goes with it, never on its own. */
const REST = String.raw`(?:="[^"\n]*"|[^\s"])*`;

const SCHEME = String.raw`[a-z][a-z\d+.-]{0,20}:\/\/`;

const URL_WORD = String.raw`(?<url>(?<![a-z\d+.-])${SCHEME}${REST})`;

/** A path standing on its own: `and/or` and `image/png` are neither. */
const PATH_WORD = String.raw`(?<path>(?<![\p{L}\p{N}_/.])\.{0,2}\/(?=\/?[\p{L}\p{N}_%@{?#])${REST})`;

/**
 * `@` may be percent-encoded, more than once. The scheme lookahead spares the
 * function name in a Firefox or Safari frame, `render@https://host/index.js`,
 * and a domain needs a letter or four numbers, which spares `react@19.2.0`.
 */
const EMAIL_WORD = String.raw`(?<email>(?:"[^"\n]{1,64}"|(?!['${"`"}])[^\s"<>()[\],;:\\@]{1,256})(?:@|%(?:25)*40)(?!blob:|${SCHEME})(?:(?=[\p{L}\p{N}%._-]*\p{L})[\p{L}\p{N}%._-]*[\p{L}\p{N}]|\d{1,3}(?:\.\d{1,3}){3}|\[(?:IPv6:)?[\da-f:.]+\])${REST})`;

/** A query or an encoded address without a path in front to recognise it by. */
const QUERY_WORD = String.raw`(?<query>(?<![^\s"'(<[:])[^\s"'(<[:]*?(?:\/[^\s"?#]{0,256}[?#](?=[^\s"])|\?[^\s"=]{0,64}=|&[^\s"=&]{1,64}=|%(?:25)*(?:2f|3[df]|26))${REST})`;

/** One pass, so no rule sees what another left of a word. */
const PRIVATE_WORD = new RegExp(
	[URL_WORD, PATH_WORD, EMAIL_WORD, QUERY_WORD].join("|"),
	"giu",
);

const CLOSING = /(?<![)\]>'`.,;:!?\\])[)\]>'`.,;:!?\\]+$/;

/** Requests the app makes outside the generated client. */
const OTHER_PATHS = [
	"/api/auth/get-session",
	"/api/auth/reset-password",
	"/api/auth/sign-in/email",
	"/api/auth/sign-out",
	"/api/auth/sign-up/email",
	"/api/auth/token",
	"/api/offline/downloads",
];

const segmentsOf = (path: string): string[] => path.split("/").filter(Boolean);

const isParameter = (segment: string): boolean => segment.startsWith("{");

const literalCount = (template: readonly string[]): number =>
	template.filter((segment) => !isParameter(segment)).length;

/**
 * The template of the endpoint a path belongs to. Its words come from the
 * API's own list and never from the path, so nothing in a path can pass for one.
 */
const endpointOf = (path: string): string => {
	const segments = segmentsOf(path);
	const api = new URL(getRuntimeConfig().apiUrl, "http://localhost").pathname;
	const [endpoint] = [
		...OTHER_PATHS,
		...[...API_PATHS, "/client-errors"].map((known) => `${api}/${known}`),
	]
		.map(segmentsOf)
		.filter(
			(template) =>
				template.length === segments.length &&
				template.every(
					(segment, at) => isParameter(segment) || segment === segments[at],
				),
		)
		.sort((a, b) => literalCount(b) - literalCount(a));
	return endpoint ? `/${endpoint.join("/")}` : "/{path}";
};

/** A URL or path as its host, its endpoint and whether it had a query. */
export const redactAddress = (address: string): string => {
	const [, scheme = "", host = "", path = "", query] =
		/^(?:([a-z][a-z\d+.-]*:\/\/)([^/?#]*))?([^?#]*)(\?[^#])?/i.exec(address) ??
		[];
	const site = `${scheme}${host.replace(/^.*@/, "")}`;
	const place = /[^/]/.test(path) ? endpointOf(path) : path.slice(0, 1);
	return `${site}${place}${query ? "?{query}" : ""}`;
};

/** A page by the id of the route the router matched. */
export const redactRoute = (route: string | undefined): string =>
	ROUTE_IDS.find((id) => id === route) ?? "/{path}";

/** Free text, such as an error message. */
export const redactText = (text: string): string =>
	text
		.replace(PRIVATE_WORD, (word: string, ...rest) => {
			const found: Record<string, string | undefined> = rest.at(-1);
			const closing = CLOSING.exec(word)?.[0] ?? "";
			const open = word.slice(0, word.length - closing.length);
			if (found.email) return `{email}${closing}`;
			if (found.query) return `{query}${closing}`;
			return `${redactAddress(open)}${closing}`;
		})
		.replace(ENTITY_ID, "{id}");

/** `at name (url:1:2)`, `at url:1:2` or `name@url:1:2`, on a hashed build file. */
const FRAME =
	/^(\s*at (?:.* \()?|[^@]*@)(https?:\/\/[^/\s]+)(\/assets\/[\w.~$-]+-[\w-]{8}\.js:\d+:\d+)(\)?)$/;

/**
 * A stack: its message is free text, and a frame keeps the script, line and
 * column when the script is one this app was built with, served by this host.
 */
export const redactStack = (stack: string, appOrigin: string): string =>
	stack
		.split("\n")
		.map((line) => {
			const [, name, origin, script, end] = FRAME.exec(line) ?? [];
			return origin === appOrigin
				? `${redactText(name)}${origin}${script}${end}`
				: redactText(line);
		})
		.join("\n");
