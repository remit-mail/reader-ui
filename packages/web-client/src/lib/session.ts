import { NetworkError, taggedFetch } from "./network-error";
import {
	closeOfflineConnections,
	deleteDatabase,
	offlineRecord,
	type Partition,
	SAVED_HEADER,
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
/**
 * How long the session check waits. A phone sends a lost first packet again after
 * one second and after three, so an answer to either still counts.
 */
const ANSWER_LIMIT = 4_000;
/** Refused requests ask for the session no more often than this. */
const ASK_SPACING = 5_000;
const controller = new AbortController();
export const sessionSignal = controller.signal;
let options: SessionOptions | undefined;
let channel: BroadcastChannel | undefined;
let leaving = false;
let firstCheck = true;
let checking: Promise<Session | null> | undefined;
let providerSignOut = false;
let onServer: ((answers: boolean) => void) | undefined;
let silence = new AbortController();
let askedAt = 0;

export const installSession = (configuration: SessionOptions): void => {
	options = configuration;
	channel = new BroadcastChannel(SIGN_OUT);
	channel.onmessage = ({ data }) => {
		if (data === SIGN_OUT) void leave(false);
	};
};

/**
 * A page that keeps mail treats a server that gives no answer as no connection.
 * The session check decides which it is, and `listener` hears each change.
 */
export const watchServer = (listener: typeof onServer): void => {
	onServer = listener;
	silence = new AbortController();
};

export const serverAnswers = (): boolean => !silence.signal.aborted;

const noteServer = (answers: boolean): void => {
	if (leaving || answers === serverAnswers()) return;
	if (answers) silence = new AbortController();
	else silence.abort(new NetworkError(new Error("Remit didn't answer.")));
	onServer?.(answers);
};

export const stopWorkerSession = (): void => {
	leaving = true;
	controller.abort();
	closeOfflineConnections();
};

const targetOf = (input: RequestInfo | URL) => {
	const target = new URL(
		input instanceof Request ? input.url : String(input),
		globalThis.location?.href ?? "http://localhost",
	);
	const sameOrigin = !globalThis.location || target.origin === location.origin;
	return { target, sameOrigin };
};

const send: typeof fetch = async (input, init) => {
	const request = input instanceof Request ? input : undefined;
	const { target, sameOrigin } = targetOf(input);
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

/**
 * While a watched server gives no answer, a request fails at once. It also asks for
 * the session, so a person who does something hears soon that the server is back.
 *
 * A request that finds out waits for the session check, so its caller sees no
 * answer before the app knows what to make of it: no connection, a session that
 * ended, or a failure of this request alone. Saved mail waits for the same check.
 */
export const sessionFetch: typeof fetch = async (input, init) => {
	const request = input instanceof Request ? input : undefined;
	const { target, sameOrigin } = targetOf(input);
	if (
		!onServer ||
		leaving ||
		!sameOrigin ||
		target.pathname.startsWith("/locales/") ||
		request?.headers.has(SAVED_HEADER)
	)
		return send(input, init);
	const silent = silence.signal;
	if (silent.aborted) {
		if (Date.now() - askedAt >= ASK_SPACING)
			void checkSession().catch(() => undefined);
		throw silent.reason;
	}
	const waiting = new AbortController();
	const stopWaiting = () => waiting.abort(silent.reason);
	// A write that is out can still get its answer, on a line too slow for the check.
	if ((init?.method ?? request?.method ?? "GET") === "GET")
		silent.addEventListener("abort", stopWaiting);
	const callerSignal = init?.signal ?? request?.signal;
	const signal = callerSignal
		? AbortSignal.any([callerSignal, waiting.signal])
		: waiting.signal;
	const response = await send(input, { ...init, signal })
		.catch(async (error) => {
			waiting.signal.throwIfAborted();
			if (error instanceof NetworkError) await settleServer();
			throw error;
		})
		.finally(() => silent.removeEventListener("abort", stopWaiting));
	if (response.status >= 500 || response.headers.has(SAVED_HEADER))
		await settleServer();
	if (response.status >= 500) silent.throwIfAborted();
	return response;
};

const settleServer = async (): Promise<void> => {
	await checkSession().catch(() => undefined);
	if (leaving) throw new DOMException("Session ended", "AbortError");
};

/** A 5xx here comes from a proxy, or from a server that can't look up who is signed in. */
const askSession = async (url: string) => {
	askedAt = Date.now();
	const limit = onServer && AbortSignal.timeout(ANSWER_LIMIT);
	const response = await send(url, {
		cache: "no-store",
		credentials: "same-origin",
		headers: { "X-Requested-With": "XMLHttpRequest" },
		signal: limit,
	}).catch((error) => {
		throw limit?.aborted ? new NetworkError(error) : error;
	});
	if (onServer && response.status >= 500)
		throw new NetworkError(new Error(`Remit answered ${response.status}`));
	const isJson =
		response.headers.get("content-type")?.split(";")[0].trim() ===
		"application/json";
	const session: Session | undefined =
		response.ok && isJson
			? await response.json().catch((error) => {
					throw error instanceof SyntaxError ? error : new NetworkError(error);
				})
			: undefined;
	return { status: response.status, session };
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
		const answer = await askSession(url).catch((error) => {
			if (!onServer || !(error instanceof NetworkError)) throw error;
			noteServer(false);
			return undefined;
		});
		if (!answer || answer.status === 401) return null;
		if (answer.status === 403) {
			renew();
			return null;
		}
		if (!answer.session)
			throw new Error(`Session check failed: ${answer.status}`);
		const { partitionKey, expiresAt } = answer.session;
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
		noteServer(true);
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
export const signOut = async (
	endSession: () => Promise<void>,
): Promise<void> => {
	await endSession();
	await leave(true);
};

/** The server refused the session, or answered for another person. */
const dropSession = (): Promise<void> =>
	leave(true, async () => {
		providerSignOut = true;
		await options?.signOut?.();
	});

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
