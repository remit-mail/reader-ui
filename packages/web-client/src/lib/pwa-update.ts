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
import { claimReload, sessionStore } from "./session-storage";
import { noopTelemetry, type Telemetry } from "./telemetry";
import { holdsTypedText, trackTypedText } from "./typed-text";

const TEN_MINUTES = 10 * 60_000;
const LEFT_UNSAVED = "remit:left-unsaved";
/** The browser keeps a page for the Back button for about ten minutes, and drops
 * it as soon as any tab finds a new worker. Each page that leaves has a note of
 * its own, because another page may still be away when this one comes back. */
const leftUnsaved = (): boolean =>
	Object.keys(localStorage).some((key) => {
		if (!key.startsWith(LEFT_UNSAVED)) return false;
		if (Date.now() - Number(localStorage.getItem(key)) < TEN_MINUTES)
			return true;
		localStorage.removeItem(key);
		return false;
	});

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

/** Only a successful fresh network config response may call this contract. */
export const observeServerBuild = (
	commit: unknown,
	registration: Pick<ServiceWorkerRegistration, "update">,
): void => {
	if (typeof commit === "string" && commit !== APP_SHA)
		void registration.update().catch(reportPwaWarning);
};

/**
 * Answers whether the browser took the worker. Without one, nothing here moves the
 * tab to a new version, and the caller falls back to `installStaleBuildReload`.
 */
export const installPwaUpdateCoordinator = async (
	pendingWrites: () => boolean,
	sink: Telemetry = noopTelemetry,
	signal?: AbortSignal,
): Promise<boolean> => {
	telemetry = sink;
	registerUpdateBlocker(pendingWrites);
	registerUpdateBlocker(holdsTypedText);
	trackTypedText(signal);
	if (!("serviceWorker" in navigator)) return false;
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
		// The network may serve the reload, and with it the same mismatch again. A
		// tab that cannot store its claim stays, because nothing would stop it.
		const guard = sessionStore();
		if (
			version === documentVersion ||
			!canUpdate() ||
			guard === null ||
			!claimReload(guard, `${documentVersion}:${version}`)
		) {
			release();
			return;
		}
		prepared = true;
		document.documentElement.inert = true;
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
	let askAgainAt = 0;
	// Every answer names the build. While this tab is behind it asks at most once
	// in ten minutes, so a failed request or installation needs no retry of its own.
	const observe = () => {
		if (!registered || !serverBuild || serverBuild === APP_SHA) return;
		if (Date.now() < askAgainAt || leftUnsaved()) return;
		askAgainAt = Date.now() + TEN_MINUTES;
		observeServerBuild(serverBuild, registered);
	};
	window.addEventListener(
		"remit:server-build",
		(event) => {
			serverBuild = (event as CustomEvent).detail;
			observe();
		},
		{ signal },
	);
	const check = () => {
		// First installation activates itself; there is no old worker to replace.
		// A tab with unsaved work does not ask: a takeover drops a page that the
		// user can still come back to with the Back button.
		const waiting = registered?.waiting;
		if (
			waiting &&
			registered?.active?.state === "activated" &&
			canUpdate() &&
			!leftUnsaved()
		)
			waiting.postMessage(CHECK_UPDATE);
		recoverSafely();
	};
	let chunkFailed = false;
	const updateForChunk = (event: Event) => {
		event.preventDefault();
		chunkFailed = true;
		if (registered)
			void registered.update().then(check).catch(reportPwaWarning);
	};
	window.addEventListener("vite:preloadError", updateForChunk, { signal });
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
			let note = "";
			window.addEventListener(
				"pagehide",
				(event) => {
					if (event.persisted && !canUpdate()) {
						note = `${LEFT_UNSAVED}:${Math.random()}`;
						localStorage.setItem(note, String(Date.now()));
					}
					pause();
				},
				{ signal },
			);
			window.addEventListener(
				"pageshow",
				(event) => {
					if (!event.persisted) return;
					localStorage.removeItem(note);
					resume();
				},
				{ signal },
			);
			return true;
		})
		.catch((error) => {
			window.removeEventListener("vite:preloadError", updateForChunk);
			reportPwaWarning(error);
			return false;
		});
};
