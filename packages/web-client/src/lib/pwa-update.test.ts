import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, mock, test } from "node:test";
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
	const unload = new AbortController();
	try {
		const refused = await installPwaUpdateCoordinator(
			() => false,
			{ ...noopTelemetry, recordError: record },
			unload.signal,
		);
		assert.equal(refused, false);
		const failedChunk = new Event("vite:preloadError", { cancelable: true });
		window.dispatchEvent(failedChunk);
		assert.equal(
			failedChunk.defaultPrevented,
			false,
			"without a worker, a missing chunk is left to the stale-build reload",
		);
		registration = Object.assign(new EventTarget(), {
			update: async () => {
				throw failure;
			},
		}) as unknown as ServiceWorkerRegistration;
		const taken = await installPwaUpdateCoordinator(
			() => false,
			{ ...noopTelemetry, recordError: record },
			unload.signal,
		);
		assert.equal(taken, true);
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
		assert.ok(!document.documentElement.inert);
	} finally {
		unload.abort();
		warn.mock.restore();
		if (original) Object.defineProperty(navigator, "serviceWorker", original);
		else Reflect.deleteProperty(navigator, "serviceWorker");
	}
});

describe("a build the server names", () => {
	const original = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");
	const serve = (detail: string) =>
		window.dispatchEvent(new CustomEvent("remit:server-build", { detail }));
	let unload: AbortController;

	const open = async (update: () => Promise<unknown>) => {
		Object.defineProperty(navigator, "serviceWorker", {
			configurable: true,
			value: Object.assign(new EventTarget(), {
				register: async () => Object.assign(new EventTarget(), { update }),
			}),
		});
		await installPwaUpdateCoordinator(
			() => false,
			noopTelemetry,
			unload.signal,
		);
	};

	beforeEach(() => {
		unload = new AbortController();
		localStorage.clear();
	});
	afterEach(() => {
		unload.abort();
		if (original) Object.defineProperty(navigator, "serviceWorker", original);
		else Reflect.deleteProperty(navigator, "serviceWorker");
	});

	test("is asked for at most once in ten minutes, also when that fails", async (t) => {
		t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
		const update = mock.fn(async () => {
			throw new Error("Failed to fetch");
		});
		await open(update);
		serve(APP_SHA);
		assert.equal(update.mock.callCount(), 0);
		serve("next-build");
		serve("next-build");
		assert.equal(update.mock.callCount(), 1);
		t.mock.timers.tick(10 * 60_000);
		serve("next-build");
		assert.equal(update.mock.callCount(), 2);
	});

	test("waits while Back can still restore a page with unsaved work", async (t) => {
		t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
		const update = mock.fn(async () => undefined);
		await open(update);
		const stay = registerUpdateBlocker(() => true);
		const leave = Object.assign(new Event("pagehide"), { persisted: true });
		window.dispatchEvent(leave);
		stay();
		serve("next-build");
		assert.equal(update.mock.callCount(), 0);
		t.mock.timers.tick(10 * 60_000);
		serve("next-build");
		assert.equal(update.mock.callCount(), 1);
	});

	test("keeps waiting for another page when this one comes back", async (t) => {
		t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
		const update = mock.fn(async () => undefined);
		await open(update);
		const move = (type: string) =>
			window.dispatchEvent(Object.assign(new Event(type), { persisted: true }));
		const stay = registerUpdateBlocker(() => true);
		move("pagehide");
		const [own] = Object.keys(localStorage);
		// Another page leaves while this one is away.
		localStorage.setItem("remit:left-unsaved:other", String(Date.now()));
		move("pageshow");
		stay();
		assert.equal(localStorage.getItem(own), null);
		serve("next-build");
		assert.equal(update.mock.callCount(), 0);
		t.mock.timers.tick(10 * 60_000);
		serve("next-build");
		assert.equal(update.mock.callCount(), 1);
		assert.equal(localStorage.length, 0, "a note that ran out is removed");
	});

	test("asks at once when the only page that was away is back", async () => {
		const update = mock.fn(async () => undefined);
		await open(update);
		const move = (type: string) =>
			window.dispatchEvent(Object.assign(new Event(type), { persisted: true }));
		const stay = registerUpdateBlocker(() => true);
		move("pagehide");
		move("pageshow");
		stay();
		serve("next-build");
		assert.equal(update.mock.callCount(), 1);
	});
});
