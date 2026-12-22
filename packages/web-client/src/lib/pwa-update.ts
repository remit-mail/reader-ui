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
 * it as soon as any tab finds a new worker. */
const leftUnsaved = (): boolean =>
	Date.now() - Number(localStorage.getItem(LEFT_UNSAVED)) < TEN_MINUTES;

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

const RELOAD_CLAIMS = "remitReloadClaims";
/** The reloads this tab claimed while session storage could not hold them. */
let claims: string[] = [];

/** The history entry holds the claims only between two documents. The router
 * compares its state to decide whether a click adds an entry, so it must not see
 * them: they leave the entry before it renders, and return past its wrapper.
 */
const takeClaims = (): void => {
	const { [RELOAD_CLAIMS]: carried, ...state } = window.history.state ?? {};
	if (!carried) return;
	claims = carried;
	window.history.replaceState(state, "");
};
const carryClaims = (): void => {
	if (claims.length === 0) return;
	History.prototype.replaceState.call(
		window.history,
		{ ...window.history.state, [RELOAD_CLAIMS]: claims },
		"",
	);
};

/** True the first time this tab claims its one reload for `mismatch`. */
const claimRecovery = (mismatch: string): boolean => {
	if (claims.includes(mismatch)) return false;
	try {
		const guard = sessionStore();
		if (guard) return claimReload(guard, mismatch);
	} catch {}
	claims.push(mismatch);
	carryClaims();
	return true;
};

/** Only a successful fresh network config response may call this contract. */
export const observeServerBuild = (
	commit: unknown,
	registration: Pick<ServiceWorkerRegistration, "update">,
): void => {
	if (typeof commit === "string" && commit !== APP_SHA)
		void registration.update().catch(reportPwaWarning);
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
	takeClaims();
	window.addEventListener("beforeunload", carryClaims, { signal });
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
		// The network may serve the reload, and with it the same mismatch again.
		if (
			version === documentVersion ||
			!canUpdate() ||
			!claimRecovery(`${documentVersion}:${version}`)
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
			window.addEventListener(
				"pagehide",
				(event) => {
					if (event.persisted && !canUpdate())
						localStorage.setItem(LEFT_UNSAVED, String(Date.now()));
					pause();
				},
				{ signal },
			);
			window.addEventListener(
				"pageshow",
				(event) => {
					if (!event.persisted) return;
					localStorage.removeItem(LEFT_UNSAVED);
					resume();
				},
				{ signal },
			);
		})
		.catch(reportPwaWarning);
};
