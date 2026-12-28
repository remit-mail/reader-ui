import { taggedFetch } from "./network-error";
import {
	closeOfflineConnections,
	deleteDatabase,
	offlineRecord,
	type Partition,
	storageLock,
} from "./offline-store";

interface Session {
	partitionKey: string;
	expiresAt: number | null;
}

interface SessionOptions {
	getToken(): Promise<string | null>;
	renewOnce?: () => boolean;
	signOut?: () => Promise<void>;
	afterSignOut?: () => void;
	signInUrl: string;
	stop(): void | Promise<void>;
	sessionUrl?: string;
}

const SIGN_OUT = "remit:sign-out";
const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;
const controller = new AbortController();
export const sessionSignal = controller.signal;
let options: SessionOptions | undefined;
let channel: BroadcastChannel | undefined;
let leaving = false;
let firstCheck = true;
let checking: Promise<Session | null> | undefined;
let providerSignOut = false;

export const installSession = (configuration: SessionOptions): void => {
	options = configuration;
	channel = new BroadcastChannel(SIGN_OUT);
	channel.onmessage = ({ data }) => {
		if (data === SIGN_OUT) void leave(false);
	};
};

export const stopWorkerSession = (): void => {
	leaving = true;
	controller.abort();
	closeOfflineConnections();
};

export const sessionFetch: typeof fetch = async (input, init) => {
	const request = input instanceof Request ? input : undefined;
	const target = new URL(
		request?.url ?? String(input),
		globalThis.location?.href ?? "http://localhost",
	);
	const sameOrigin = !globalThis.location || target.origin === location.origin;
	const identity = sameOrigin && target.pathname.startsWith("/api/auth/");
	const locale = sameOrigin && target.pathname.startsWith("/locales/");
	// A session that the server refused still ends there, after the wipe.
	const logout =
		providerSignOut && sameOrigin && target.pathname === "/api/auth/sign-out";
	if (logout) providerSignOut = false;
	if (!logout && leaving) throw new DOMException("Session ended", "AbortError");
	const method = init?.method ?? request?.method;
	const token =
		options && !identity && !locale && (sameOrigin || method !== "PUT")
			? await options.getToken()
			: undefined;
	const headers = new Headers(init?.headers ?? request?.headers);
	if (token) headers.set("Authorization", `Bearer ${token}`);
	const callerSignal = init?.signal ?? request?.signal;
	const signal = logout
		? callerSignal
		: callerSignal
			? AbortSignal.any([sessionSignal, callerSignal])
			: sessionSignal;
	signal?.throwIfAborted();
	const response = await taggedFetch(input, { ...init, headers, signal });
	signal?.throwIfAborted();
	if (response.status === 401 && !identity) renew();
	return response;
};

export const renew = (signOutOnFailure = true): void => {
	if (!options || leaving || !navigator.onLine) return;
	if (options.renewOnce?.()) leaving = true;
	else if (signOutOnFailure) void dropSession();
};

export const checkSession = (
	url = options?.sessionUrl,
): Promise<Session | null> => {
	if (!url || !navigator.onLine) return Promise.resolve(null);
	checking ??= (async () => {
		const response = await sessionFetch(url, {
			cache: "no-store",
			credentials: "same-origin",
			headers: { "X-Requested-With": "XMLHttpRequest" },
		});
		if (response.status === 401) return null;
		if (response.status === 403) {
			renew();
			return null;
		}
		if (
			!response.ok ||
			response.headers.get("content-type")?.split(";")[0].trim() !==
				"application/json"
		)
			throw new Error(`Session check failed: ${response.status}`);
		const { partitionKey, expiresAt }: Session = await response.json();
		if (typeof partitionKey !== "string" || !partitionKey)
			throw new Error("Session partition key is empty");
		const session = { partitionKey, expiresAt: expiresAt ?? null };
		if (!options) return session;
		const offline = await offlineRecord<Partition>("partition");
		if (offline && offline.key !== session.partitionKey) {
			await dropSession();
			return null;
		}
		if (firstCheck) {
			firstCheck = false;
			if (
				session.expiresAt != null &&
				session.expiresAt - Date.now() < THREE_DAYS
			)
				renew(false);
		}
		return session;
	})().finally(() => {
		checking = undefined;
	});
	return checking;
};

export const SIGN_OUT_FAILED =
	"Couldn't sign you out. You are still signed in.";

/**
 * The person signs out. The server ends the session first: when it can't, this
 * rejects, and the person stays signed in with everything as it was.
 */
export const signOut = async (endSession = options?.signOut): Promise<void> => {
	await endSession?.();
	await leave(true);
};

/** The server refused the session, or answered for another person. */
const dropSession = (): Promise<void> =>
	leave(true, async () => {
		providerSignOut = true;
		await options?.signOut?.();
	});

const EARLIER_SIGN_OUT = "remit-signing-out=";

/**
 * Releases up to ui-v0.2.124 kept a sign-out that the server had not confirmed
 * in a cookie, for 400 days at most. From 2028-02-01 this can go, together with
 * `forgetEarlierSignOut`, the branch in `mountApp`, the step in
 * `offline-consumer.ts` and the paragraph in `pwa.md`.
 */
export const hasEarlierSignOut = (): boolean =>
	document.cookie.includes(EARLIER_SIGN_OUT);

export const forgetEarlierSignOut = (): void => {
	// biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing without HTTPS, and answers later
	document.cookie = `${EARLIER_SIGN_OUT}; Path=/; Max-Age=0`;
};

async function leave(
	initiator: boolean,
	endSession?: () => Promise<void>,
): Promise<void> {
	if (leaving) return;
	leaving = true;
	if (initiator) {
		// Until this page is gone the session can still be there, so the other tabs wait for that.
		void navigator.locks?.request(SIGN_OUT, () => new Promise(() => {}));
		channel?.postMessage(SIGN_OUT);
	}
	channel?.close();
	controller.abort();
	try {
		await Promise.allSettled([Promise.resolve().then(() => options?.stop())]);
		const cleanup = async () => {
			const [registrations, databases, cacheNames] = await Promise.allSettled([
				Promise.resolve().then(() =>
					navigator.serviceWorker?.getRegistrations(),
				),
				Promise.resolve().then(() => (initiator ? indexedDB.databases() : [])),
				Promise.resolve().then(() => (initiator ? caches.keys() : [])),
			]);
			await Promise.allSettled([
				...(registrations.status === "fulfilled"
					? (registrations.value ?? [])
					: []
				).map(async (registration) => {
					try {
						for (const worker of [
							registration.active,
							registration.waiting,
							registration.installing,
						])
							worker?.postMessage(SIGN_OUT);
					} finally {
						await registration.unregister();
					}
				}),
				Promise.resolve().then(closeOfflineConnections),
				...(databases.status === "fulfilled" ? databases.value : []).flatMap(
					({ name }) =>
						name ? [Promise.resolve().then(() => deleteDatabase(name))] : [],
				),
				...(cacheNames.status === "fulfilled" ? cacheNames.value : []).map(
					(name) => Promise.resolve().then(() => caches.delete(name)),
				),
				Promise.resolve().then(() => {
					if (initiator) localStorage.clear();
				}),
				Promise.resolve().then(() => sessionStorage.clear()),
			]);
		};
		if (initiator) await storageLock(cleanup);
		else await cleanup();
	} finally {
		await endSession?.().catch(() => undefined);
		if (initiator && options?.afterSignOut) options.afterSignOut();
		else {
			if (!initiator) await navigator.locks?.request(SIGN_OUT, () => {});
			location.replace(options?.signInUrl ?? "/");
		}
	}
}
