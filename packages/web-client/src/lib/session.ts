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
	signOut(): void | Promise<void>;
	signInUrl: string;
	stop(): void | Promise<void>;
	sessionUrl?: string;
}

const SIGN_OUT = "remit:sign-out";
/**
 * Kept from a sign-out until the provider confirms it. It is a cookie, so that
 * the server sees it too, and goes along wherever the session cookie does.
 */
const SIGNING_OUT = "remit-signing-out=true";
/** The longest that a browser keeps a cookie. */
const SIGNING_OUT_SECONDS = 400 * 24 * 60 * 60;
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
	// Better Auth's provider action clears its HttpOnly cookie after the wipe.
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
	else if (signOutOnFailure) void signOut();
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
			await signOut();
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

export const isSigningOut = (): boolean =>
	document.cookie.split("; ").includes(SIGNING_OUT);

const keepSigningOut = (seconds: number): void => {
	// biome-ignore lint/suspicious/noDocumentCookie: the Cookie Store API is missing without HTTPS, and answers later
	document.cookie = `${SIGNING_OUT}; Path=/; SameSite=Lax; Max-Age=${seconds}`;
};

/** Rejects while the server has not ended the session. */
const endSession = async (
	providerAction: () => void | Promise<void>,
): Promise<void> => {
	providerSignOut = true;
	const answer = providerAction();
	if (!answer) return;
	keepSigningOut(SIGNING_OUT_SECONDS);
	await answer;
	keepSigningOut(0);
};

/** Repeats the sign-out that an earlier page could not finish. */
export const finishSignOut = async (
	providerAction: () => void | Promise<void>,
): Promise<void> => {
	// Another tab was first, and somebody may have signed in again since.
	if (!isSigningOut()) return location.replace("/");
	await endSession(providerAction);
};

export const signOut = (
	providerAction?: () => void | Promise<void>,
): Promise<void> => leave(true, providerAction);

async function leave(
	initiator: boolean,
	providerAction = options?.signOut,
): Promise<void> {
	if (leaving) return;
	leaving = true;
	if (initiator) channel?.postMessage(SIGN_OUT);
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
		if (initiator && providerAction) {
			// The next start finishes it. This page has to go, or it would keep the
			// worker alive for whoever signs in next.
			await endSession(providerAction).catch(() =>
				location.replace(options?.signInUrl ?? "/"),
			);
		} else {
			location.replace(options?.signInUrl ?? "/");
		}
	}
}
