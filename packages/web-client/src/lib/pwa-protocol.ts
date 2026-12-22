export const CHECK_UPDATE = "remit:check-update";
/** Not the older "remit:worker-version": a client that asks that one reloads on
 * the answer without a guard for a calendar draft, a filter or typed text. */
export const WORKER_VERSION = "remit:worker-build";
export const SHELL_VERSION = "remit:shell-version";
export const CLEAN_SHELL_CACHES = "remit:clean-shell-caches";
export const shellCacheName = (commit: string, time: string): string =>
	`remit-shell-${commit}-${time}`;

const isPrivatePath = (pathname: string): boolean =>
	/^\/(?:api|content|outbox-upload|upload|uploads|cdn-cgi|oauth|auth|login|logout|signin|signout|sign-in|sign-up|reset-password|forgot-password|verify-email|callback)(?:\/|$)/i.test(
		pathname,
	);

/** Private endpoints must never read from the app shell's precache. */
export const isAppRequest = (url: URL): boolean =>
	url.searchParams.get("reauth") !== "1" && !isPrivatePath(url.pathname);

/** Host pages and file paths are not the app's. */
export const isAppPath = (
	pathname: string,
	navigationDenylist: readonly string[] = [],
): boolean =>
	!isPrivatePath(pathname) &&
	!/(?:\.|%2e)[^/]+\/?$/i.test(pathname) &&
	!navigationDenylist.some(
		(path) =>
			pathname === path ||
			pathname.startsWith(path.endsWith("/") ? path : `${path}/`),
	);

/** Navigations to host pages or file paths must reach the server. */
export const isAppNavigation = (
	url: URL,
	navigationDenylist: readonly string[] = [],
): boolean =>
	url.searchParams.get("reauth") !== "1" &&
	isAppPath(url.pathname, navigationDenylist);

/** The reply, or undefined when none comes: a suspended tab gives no answer. */
export const askClient = (
	client: { postMessage(message: unknown, transfer: Transferable[]): void },
	message: string,
): Promise<unknown> =>
	new Promise((resolve) => {
		const channel = new MessageChannel();
		const finish = (safe: unknown) => {
			clearTimeout(timeout);
			channel.port1.close();
			resolve(safe);
		};
		const timeout = setTimeout(() => finish(undefined), 1500);
		channel.port1.onmessage = (event) => finish(event.data);
		client.postMessage(message, [channel.port2]);
	});
