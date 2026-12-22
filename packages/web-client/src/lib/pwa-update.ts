import { QueryClient } from "@tanstack/react-query";
import { APP_BUILD_TIME, APP_SHA } from "./app-info";
import { recordError } from "./console-errors";
import {
	askClient,
	CHECK_UPDATE,
	CLEAN_SHELL_CACHES,
	SHELL_VERSION,
	shellCacheName,
	WORKER_VERSION,
} from "./pwa-protocol";
import { noopTelemetry, type Telemetry } from "./telemetry";
import { holdsTypedText, trackTypedText } from "./typed-text";

const blockers = new Set<() => boolean>();
let prepared = false;
let warningReported = false;
let telemetry = noopTelemetry;

const reportPwaWarning = (reason: unknown): void => {
	if (warningReported) return;
	warningReported = true;
	const error = reason instanceof Error ? reason : new Error(String(reason));
	recordError(`Warning: Service worker unavailable: ${error.message}`);
	console.warn("Service worker unavailable", error);
	telemetry.recordError(error, {
		severity: "warning",
		feature: "service-worker",
	});
};

/** Return true while an operation (including a U2 storage write) blocks updating.
 * Synchronous readers must reflect current state, not a delayed React effect.
 */
export const registerUpdateBlocker = (blocked: () => boolean): (() => void) => {
	blockers.add(blocked);
	return () => {
		blockers.delete(blocked);
	};
};
export const isUpdatePrepared = (): boolean => prepared;
// The existing blocker set, scoped to one operation.
let holds = 0;
registerUpdateBlocker(() => holds > 0);
export const holdUpdates = async <T>(work: () => Promise<T>): Promise<T> => {
	holds++;
	try {
		return await work();
	} finally {
		holds--;
	}
};
export const canUpdate = (): boolean =>
	![...blockers].some((blocked) => blocked());

// Retries a failed worker request with react-query's exponential backoff.
const updates = new QueryClient();

/** Only a successful fresh network config response may call this contract. */
export const observeServerBuild = (
	commit: unknown,
	registration: Pick<ServiceWorkerRegistration, "update">,
): void => {
	if (typeof commit === "string" && commit !== APP_SHA)
		void updates
			.fetchQuery({
				queryKey: ["worker-update", commit],
				queryFn: () => registration.update().then(() => true),
				retry: 10,
				gcTime: 0,
			})
			.catch(reportPwaWarning);
};

export const installPwaUpdateCoordinator = (
	pendingWrites: () => boolean,
	sink: Telemetry = noopTelemetry,
	signal?: AbortSignal,
): Promise<void> | undefined => {
	telemetry = sink;
	registerUpdateBlocker(pendingWrites);
	registerUpdateBlocker(holdsTypedText);
	trackTypedText(signal);
	if (!("serviceWorker" in navigator)) return;
	const sw = navigator.serviceWorker;
	let reloaded = false;
	let registered: ServiceWorkerRegistration | undefined;
	const documentVersion = shellCacheName(APP_SHA, APP_BUILD_TIME);
	const reload = () => {
		if (reloaded) return;
		reloaded = true;
		window.location.reload();
	};
	const release = () => {
		prepared = false;
		document.documentElement.inert = false;
	};
	// The worker takes over without asking. Recover only this document, once its
	// own draft/write barrier clears.
	const recover = async () => {
		const active = sw.controller;
		if (
			!active ||
			reloaded ||
			!registered ||
			registered.waiting ||
			registered.installing
		)
			return;
		const version = await askClient(active, WORKER_VERSION);
		if (active !== sw.controller || reloaded || typeof version !== "string")
			return;
		if (version === documentVersion || !canUpdate()) {
			release();
			return;
		}
		prepared = true;
		document.documentElement.inert = true;
		// The worker/document versions prevent recovery loops across loads;
		// the in-memory guard handles concurrent checks within this document.
		try {
			reload();
		} catch (error) {
			release();
			throw error;
		}
	};
	const recoverSafely = () => {
		void recover().catch((error) => {
			release();
			reportPwaWarning(error);
		});
	};
	sw.addEventListener(
		"message",
		(event) => {
			if (event.data === SHELL_VERSION)
				event.ports[0]?.postMessage(shellCacheName(APP_SHA, APP_BUILD_TIME));
		},
		{ signal },
	);
	sw.addEventListener(
		"controllerchange",
		() => {
			sw.controller?.postMessage(CLEAN_SHELL_CACHES);
			recoverSafely();
		},
		{ signal },
	);
	let serverBuild: unknown;
	const observe = () => {
		if (registered) observeServerBuild(serverBuild, registered);
	};
	updates.mount();
	signal?.addEventListener("abort", () => updates.unmount(), { once: true });
	window.addEventListener(
		"remit:server-build",
		(event) => {
			const { detail } = event as CustomEvent;
			if (detail === serverBuild) return;
			serverBuild = detail;
			observe();
		},
		{ signal },
	);
	// Every answer names the build, but each build is asked for once. Coming back
	// to the tab asks again, in case that one request came too early.
	document.addEventListener(
		"visibilitychange",
		() => {
			if (document.visibilityState === "visible") observe();
		},
		{ signal },
	);
	const check = () => {
		// First installation activates itself; there is no old worker to replace.
		// A tab with unsaved work does not ask: a takeover drops a page that the
		// user can still come back to with the Back button.
		const waiting = registered?.waiting;
		if (waiting && registered?.active?.state === "activated" && canUpdate())
			waiting.postMessage(CHECK_UPDATE);
		recoverSafely();
	};
	let chunkFailed = false;
	window.addEventListener(
		"vite:preloadError",
		(event) => {
			event.preventDefault();
			chunkFailed = true;
			if (registered)
				void registered.update().then(check).catch(reportPwaWarning);
		},
		{ signal },
	);
	return sw
		.register("/sw.js", { scope: "/", updateViaCache: "none" })
		.then((registration) => {
			registered = registration;
			const watchInstall = () => {
				const installing = registration.installing;
				if (!installing) return;
				let installed = false;
				installing.addEventListener(
					"statechange",
					() => {
						if (installing.state === "installed") installed = true;
						if (installing.state === "redundant" && !installed)
							reportPwaWarning(new Error("Service worker installation failed"));
						check();
					},
					{ signal },
				);
			};
			watchInstall();
			observe();
			if (chunkFailed)
				void registration.update().then(check).catch(reportPwaWarning);
			sw.controller?.postMessage(CLEAN_SHELL_CACHES);
			registration.addEventListener("updatefound", watchInstall, { signal });
			let timer: ReturnType<typeof setInterval> | undefined;
			const resume = () => {
				clearInterval(timer);
				check();
				timer = setInterval(check, 5000);
			};
			const pause = () => {
				clearInterval(timer);
				release();
			};
			const abort = () => {
				reloaded = true;
				pause();
			};
			signal?.addEventListener("abort", abort, { once: true });
			if (signal?.aborted) abort();
			else resume();
			window.addEventListener("pagehide", pause, { signal });
			window.addEventListener(
				"pageshow",
				(event) => {
					if (event.persisted) resume();
				},
				{ signal },
			);
		})
		.catch(reportPwaWarning);
};
