/**
 * What a public issue report may not carry, taken out of any text or address.
 * The issue tracker is public, so this leaves the kind of page, request or
 * script and drops who and what it was about.
 */

/** An id is 25 base36 characters. A correlation id is a UUID and stays. */
const ENTITY_ID = /(?<![0-9a-z])[0-9a-z]{25}(?![0-9a-z])/g;

/**
 * `@` may be percent-encoded, more than once. The scheme lookahead spares a
 * Firefox or Safari stack frame, which reads `render@https://host/index.js`,
 * and a domain needs a letter or four numbers, which spares `react@19.2.0`.
 */
const EMAIL =
	/(?:"[^"\n]{1,64}"|(?!')[^\s"<>()[\],;:\\/@`]{1,256})(?:@|%(?:25)*40)(?!blob:|[a-z][a-z\d+.-]*:\/\/)(?:(?=[\p{L}\p{N}%._-]*\p{L})[\p{L}\p{N}%._-]*[\p{L}\p{N}]|\d{1,3}(?:\.\d{1,3}){3}|\[(?:IPv6:)?[\da-f:.]+\])/giu;

/** A URL, or a path standing on its own: `and/or` and `image/png` are neither. */
const ADDRESS =
	/(?:\b[a-z][a-z\d+.-]{0,20}:\/\/|(?<![\w/.])\/(?=[\w%@{]))[^\s"<>`\\]+/gi;

const USERINFO = /^([a-z][a-z\d+.-]*:\/\/)[^/?#]*@/i;

/** A script or stylesheet, with the line and column a stack frame adds. */
const SCRIPT =
	/^([^?#]*\.(?:[cm]?[jt]sx?|css|wasm))(?:\?[^:]*)?((?::\d+){0,2}[^\w/?#]*)$/i;

const PARTS = /^([a-z][a-z\d+.-]*:\/\/[^/?#]*)?([^?#]*)(?:\?([^#]*))?(#.*)?$/is;

const ROUTE_WORD = /^(?:[a-z]{1,20}(?:[-_][a-z]{1,20})*|v\d+)?$/;

const redactIdentifiers = (text: string): string =>
	text.replace(EMAIL, "{email}").replace(ENTITY_ID, "{id}");

const redactQuery = (query: string): string => {
	const names = query
		.split("&")
		.flatMap((pair) => /^(\w{1,24})=/.exec(pair)?.[1] ?? []);
	return names.length === 0
		? ""
		: `?${names.map((name) => `${name}={value}`).join("&")}`;
};

/**
 * One URL or path: the host and the fixed words of the route stay, every other
 * path segment becomes `{id}` and every query value `{value}`. A segment nobody
 * recognises goes, so a new kind of id or token is out by default.
 */
export const redactAddress = (address: string): string => {
	const anonymous = address.replace(USERINFO, "$1");
	const script = SCRIPT.exec(anonymous);
	if (script) return redactIdentifiers(`${script[1]}${script[2]}`);
	const [, origin = "", path = "", query = "", fragment = ""] =
		PARTS.exec(anonymous) ?? [];
	const route = path
		.split("/")
		.map((segment) => (ROUTE_WORD.test(segment) ? segment : "{id}"))
		.join("/");
	const panel = /^#[a-z]{1,20}$/.test(fragment) ? fragment : "";
	return redactIdentifiers(`${origin}${route}${redactQuery(query)}${panel}`);
};

/** Free text, such as an error message or a stack, with the addresses in it. */
export const redactText = (text: string): string =>
	redactIdentifiers(
		text.replace(ADDRESS, (match) => {
			const punctuation = /[)\]'.,;:!]*$/.exec(match)?.[0] ?? "";
			const address = match.slice(0, match.length - punctuation.length);
			return `${redactAddress(address)}${punctuation}`;
		}),
	);
