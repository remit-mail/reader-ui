/**
 * The build this document runs, as `config.js` names it, so that a release which
 * changes no script leaves every script its name.
 */

/** The page's own entry script. Its name is a hash over every script it can reach. */
export const entryScript = (): string | undefined =>
	globalThis.document
		?.querySelector<HTMLScriptElement>('script[type="module"][src]')
		?.getAttribute("src") ?? undefined;

/**
 * An update can land between the page and its `config.js`, and the page then
 * reads the name of a build whose scripts it does not run. Such a page has no
 * known build, so it counts as behind and moves on.
 */
const build = globalThis.__REMIT_CONFIG__?.build;
const own = build?.entry === entryScript() ? build : undefined;

/** The full git SHA, or "dev" for a page that `config.js` names no build for. */
export const APP_SHA: string = own?.commit ?? "dev";
/** An ISO timestamp. */
export const APP_BUILD_TIME: string = own?.time ?? "unknown";

/** First 7 characters of the SHA, matching git's default short form. */
export const APP_SHORT_SHA: string = APP_SHA.slice(0, 7);

/**
 * True when `APP_SHA` is a real git commit — a build that was given the commit
 * (via `GITHUB_SHA` at build time). A local build with no git resolves to the
 * literal "dev", which is not a commit and must not be linked (a
 * `/commit/dev` URL is a dead link).
 */
export const APP_SHA_IS_COMMIT = /^[0-9a-f]{40}$/.test(APP_SHA);

/** Commit URL for the build, or undefined when the build has no real SHA. */
export const GITHUB_COMMIT_URL: string | undefined = APP_SHA_IS_COMMIT
	? `https://github.com/remit-mail/reader/commit/${APP_SHA}`
	: undefined;
