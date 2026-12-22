import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { APP_SHA } from "./app-info";
import { getRecentErrors } from "./console-errors";
import { getCurrentFatalError } from "./fatal-error";
import {
	canUpdate,
	installPwaUpdateCoordinator,
	observeServerBuild,
	registerUpdateBlocker,
} from "./pwa-update";
import { noopTelemetry } from "./telemetry";

test("composition and pending writes independently block an update", () => {
	let composing = true;
	let pending = false;
	const removeCompose = registerUpdateBlocker(() => composing);
	const removeWrite = registerUpdateBlocker(() => pending);
	assert.equal(canUpdate(), false);
	composing = false;
	pending = true;
	assert.equal(canUpdate(), false);
	pending = false;
	assert.equal(canUpdate(), true);
	removeCompose();
	removeWrite();
});
test("a fresh server mismatch requests a worker update instead of reloading", () => {
	let updates = 0;
	const registration = {
		update: async () => {
			updates++;
			return {} as ServiceWorkerRegistration;
		},
	};
	observeServerBuild(APP_SHA, registration);
	observeServerBuild(undefined, registration);
	assert.equal(updates, 0);
	observeServerBuild("next-build", registration);
	assert.equal(updates, 1);
});

test("a rejected registration and updates report one warning without a fatal", async () => {
	const failure = new TypeError("Service worker failed during installation");
	const original = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");
	let registration: ServiceWorkerRegistration | undefined;
	const sw = Object.assign(new EventTarget(), {
		register: async () => {
			if (!registration) throw failure;
			return registration;
		},
	});
	Object.defineProperty(navigator, "serviceWorker", {
		configurable: true,
		value: sw,
	});
	const warn = mock.method(console, "warn", () => undefined);
	const record = mock.fn();
	try {
		installPwaUpdateCoordinator(() => false, {
			...noopTelemetry,
			recordError: record,
		});
		await new Promise<void>((resolve) => setImmediate(resolve));
		observeServerBuild("next-build", {
			update: async () => {
				throw failure;
			},
		});
		await new Promise<void>((resolve) => setImmediate(resolve));
		registration = Object.assign(new EventTarget(), {
			update: async () => {
				throw failure;
			},
		}) as unknown as ServiceWorkerRegistration;
		installPwaUpdateCoordinator(() => false, {
			...noopTelemetry,
			recordError: record,
		});
		await new Promise<void>((resolve) => setImmediate(resolve));
		window.dispatchEvent(new Event("vite:preloadError", { cancelable: true }));
		await new Promise<void>((resolve) => setImmediate(resolve));
		assert.equal(getCurrentFatalError(), null);
		assert.equal(record.mock.callCount(), 1);
		assert.deepEqual(record.mock.calls[0].arguments, [
			failure,
			{ severity: "warning", feature: "service-worker" },
		]);
		assert.equal(warn.mock.callCount(), 1);
		assert.match(
			getRecentErrors().at(-1) ?? "",
			/^Warning: Service worker unavailable:/,
		);
		assert.equal(document.documentElement.inert, undefined);
	} finally {
		window.dispatchEvent(new Event("pagehide"));
		warn.mock.restore();
		if (original) Object.defineProperty(navigator, "serviceWorker", original);
		else Reflect.deleteProperty(navigator, "serviceWorker");
	}
});

/** Loads this document under a worker of `version` and says whether it reloads. */
const loadUnder = async (version: string): Promise<boolean> => {
	const original = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");
	const controller = {
		postMessage: (_message: unknown, ports?: MessagePort[]) =>
			ports?.[0]?.postMessage(version),
	};
	Object.defineProperty(navigator, "serviceWorker", {
		configurable: true,
		value: Object.assign(new EventTarget(), {
			controller,
			register: async () => new EventTarget(),
		}),
	});
	// jsdom reports the navigation it does not implement, which is the reload.
	const reloads = mock.method(console, "error", () => undefined);
	const unload = new AbortController();
	try {
		await installPwaUpdateCoordinator(
			() => false,
			noopTelemetry,
			unload.signal,
		);
		await new Promise((resolve) => setTimeout(resolve, 50));
		return reloads.mock.callCount() > 0;
	} finally {
		unload.abort();
		reloads.mock.restore();
		if (original) Object.defineProperty(navigator, "serviceWorker", original);
		else Reflect.deleteProperty(navigator, "serviceWorker");
	}
};

test("a mismatch reloads the tab once, however often the network serves it again", async () => {
	sessionStorage.clear();
	assert.equal(await loadUnder("remit-shell-older"), true);
	assert.equal(await loadUnder("remit-shell-older"), false);
	assert.equal(document.documentElement.inert, false);
	assert.equal(
		await loadUnder("remit-shell-newer"),
		true,
		"another worker is another mismatch",
	);
});

test("a full session store neither strands the tab nor loops it", async () => {
	sessionStorage.clear();
	let type = "navigate";
	const full = mock.method(Storage.prototype, "setItem", () => {
		throw new DOMException("Session store is full", "QuotaExceededError");
	});
	const navigation = mock.method(performance, "getEntriesByType", () => [
		{ type },
	]);
	try {
		assert.equal(await loadUnder("remit-shell-older"), true);
		type = "reload";
		assert.equal(await loadUnder("remit-shell-older"), false);
	} finally {
		full.mock.restore();
		navigation.mock.restore();
	}
});
