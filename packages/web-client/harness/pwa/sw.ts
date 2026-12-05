/// <reference lib="webworker" />
import { REFRESH_TAG } from "../../src/lib/background-refresh.ts";
import { SAVE_FAILED, storageLock } from "../../src/lib/offline-store.ts";
import {
	activateWhenSafe,
	askClient,
	CHECK_UPDATE,
	CLEAN_SHELL_CACHES,
	isAppNavigation,
	isAppRequest,
	SHELL_VERSION,
	shellCacheName,
	WORKER_VERSION,
} from "../../src/lib/pwa-protocol.ts";
import {
	sessionFetch,
	sessionSignal,
	stopWorkerSession,
} from "../../src/lib/session.ts";
import { refreshInBackground } from "./background-refresh.ts";
import { respondReading } from "./reading-store.ts";

declare const self: ServiceWorkerGlobalScope & {
	__WB_MANIFEST: { url: string; revision: string | null }[];
};
declare const __APP_SHA__: string;
declare const __APP_BUILD_TIME__: string;
declare const __REMIT_PWA_NAVIGATION_DENYLIST__: readonly string[];

// Each build owns its cache. Activating a new worker must not remove chunks
// still used by clients of the previous worker. Tenant stores are independent.
const cacheName = shellCacheName(__APP_SHA__, __APP_BUILD_TIME__);
const assets = new Set(
	self.__WB_MANIFEST.map(({ url }) => new URL(url, self.location.origin).href),
);

self.addEventListener("install", (event) => {
	event.waitUntil(
		(async () => {
			const cache = await storageLock(async () => {
				sessionSignal.throwIfAborted();
				return caches.open(cacheName);
			});
			await Promise.all(
				[...assets].map(async (url) => {
					const response = await sessionFetch(url, { cache: "reload" });
					if (response.status !== 200 || response.redirected)
						throw new Error(`Precache refused ${url} (${response.status})`);
					sessionSignal.throwIfAborted();
					await cache.put(url, response);
				}),
			);
		})(),
	);
});
self.addEventListener("activate", (event) => {
	if (!sessionSignal.aborted) event.waitUntil(self.clients.claim());
});
self.addEventListener("periodicsync", ((
	event: ExtendableEvent & { tag: string },
) => {
	if (sessionSignal.aborted || event.tag !== REFRESH_TAG) return;
	event.waitUntil(refreshInBackground());
}) as EventListener);
let checking: Promise<boolean> | undefined;
self.addEventListener("message", (event) => {
	if (event.data === "remit:sign-out") stopWorkerSession();
	if (sessionSignal.aborted) return;
	if (event.data === WORKER_VERSION) {
		event.ports[0]?.postMessage(cacheName);
		return;
	}
	if (event.data === CLEAN_SHELL_CACHES) {
		event.waitUntil(
			(async () => {
				const tabs = await self.clients.matchAll({
					type: "window",
					includeUncontrolled: true,
				});
				const versions = await Promise.all(
					tabs.map((tab) => askClient(tab, SHELL_VERSION)),
				);
				if (
					!sessionSignal.aborted &&
					versions.every((version) => version === cacheName)
				) {
					for (const name of await caches.keys()) {
						if (self.registration.installing || self.registration.waiting)
							return;
						if (
							name.startsWith("remit-shell-") &&
							name.slice(-24) < cacheName.slice(-24)
						)
							await caches.delete(name);
					}
				}
			})(),
		);
		return;
	}
	if (event.data !== CHECK_UPDATE) return;
	checking ??= activateWhenSafe(
		() => self.clients.matchAll({ type: "window", includeUncontrolled: true }),
		() => self.skipWaiting(),
	).finally(() => {
		checking = undefined;
	});
	event.waitUntil(checking);
});
const shellResponse = async (request: Request): Promise<Response> =>
	(await caches.match(request, { cacheName })) ?? sessionFetch(request);

self.addEventListener("fetch", (event) => {
	if (sessionSignal.aborted) return;
	const { request } = event;
	const reading = respondReading(
		request,
		self.location.origin,
		(work) => event.waitUntil(work),
		async () =>
			(await self.clients.get(event.clientId))?.postMessage({
				type: SAVE_FAILED,
			}),
	);
	if (reading) {
		event.respondWith(reading);
		return;
	}
	const url = new URL(request.url);
	if (
		request.method !== "GET" ||
		url.origin !== self.location.origin ||
		!isAppRequest(url)
	)
		return;
	if (request.mode === "navigate") {
		if (!isAppNavigation(url, __REMIT_PWA_NAVIGATION_DENYLIST__)) return;
		event.respondWith(
			shellResponse(new Request(new URL("/", self.location.origin))),
		);
		return;
	}
	// Never runtime-cache API, authentication or mail content responses.
	if (assets.has(request.url)) {
		event.respondWith(shellResponse(request));
	} else if (/^\/(?:assets|spellcheck|locales|fonts)\//.test(url.pathname)) {
		event.respondWith(
			(async () => {
				for (const name of await caches.keys()) {
					if (!name.startsWith("remit-shell-")) continue;
					const response = await caches.match(request, {
						cacheName: name,
						ignoreSearch: true,
					});
					if (response) return response;
				}
				return sessionFetch(request);
			})(),
		);
	}
});
