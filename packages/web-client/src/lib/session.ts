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
const RENEWED = "remit:session-renewed";
const PARTITION = "remit:session-partition";
const THREE_DAYS = 3 * 24 * 60 * 60 * 1000;
const controller = new AbortController();
export const sessionSignal = controller.signal;
let options: SessionOptions | undefined;
let channel: BroadcastChannel | undefined;
let leaving = false;
let renewing = false;
let firstCheck = true;
let checking: Promise<Session | null> | undefined;
let providerSignOut = false;

export const storedPartitionKey = (): string | undefined =>
	globalThis.localStorage?.getItem(PARTITION) ?? undefined;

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
	if (
		response.status === 401 &&
		(!identity || target.pathname === "/api/auth/token")
	)
		renew();
	return response;
};

const renewOnce = (): boolean => {
	if (!options?.renewOnce || leaving || renewing) return false;
	renewing = options.renewOnce();
	if (renewing) sessionStorage.setItem(RENEWED, "1");
	return renewing;
};

export const renew = (): void => {
	if (!options || leaving || renewing || !navigator.onLine) return;
	if (sessionStorage.getItem(RENEWED) || !renewOnce()) void signOut();
};

export const checkSession = (
	url = options?.sessionUrl ?? "/api/session",
): Promise<Session | null> => {
	if (!url || sessionSignal.aborted || !navigator.onLine)
		return Promise.resolve(null);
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
		const stored = storedPartitionKey();
		const offline = await offlineRecord<Partition>("partition");
		sessionSignal.throwIfAborted();
		if (
			(stored && stored !== session.partitionKey) ||
			(offline && offline.key !== session.partitionKey)
		) {
			await signOut();
			return null;
		}
		localStorage.setItem(PARTITION, session.partitionKey);
		const renewed = sessionStorage.getItem(RENEWED);
		if (!renewing) sessionStorage.removeItem(RENEWED);
		if (firstCheck) {
			firstCheck = false;
			if (
				!renewed &&
				session.expiresAt != null &&
				session.expiresAt - Date.now() < THREE_DAYS
			)
				renewOnce();
		}
		return session;
	})().finally(() => {
		checking = undefined;
	});
	return checking;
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
		await options?.stop();
		const registrations =
			(await navigator.serviceWorker?.getRegistrations()) ?? [];
		for (const registration of registrations) {
			for (const worker of [
				registration.active,
				registration.waiting,
				registration.installing,
			])
				worker?.postMessage(SIGN_OUT);
		}
		await Promise.all(
			registrations.map((registration) => registration.unregister()),
		);
		closeOfflineConnections();
		if (!initiator) {
			sessionStorage.clear();
			return;
		}
		await storageLock(async () => {
			await Promise.all(
				(await indexedDB.databases()).flatMap(({ name }) =>
					name ? [deleteDatabase(name)] : [],
				),
			);
			await Promise.all((await caches.keys()).map((key) => caches.delete(key)));
			localStorage.clear();
			sessionStorage.clear();
		});
	} finally {
		if (initiator && providerAction) {
			providerSignOut = true;
			await providerAction();
			providerSignOut = false;
		} else {
			location.replace(options?.signInUrl ?? "/");
		}
	}
}
