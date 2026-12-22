import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, mock, test } from "node:test";
import { QueryClient } from "@tanstack/react-query";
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
		installPwaUpdateCoordinator(
			new QueryClient(),
			{ ...noopTelemetry, recordError: record },
			unload.signal,
		);
		await new Promise<void>((resolve) => setImmediate(resolve));
		registration = Object.assign(new EventTarget(), {
			update: async () => {
				throw failure;
			},
		}) as unknown as ServiceWorkerRegistration;
		installPwaUpdateCoordinator(
			new QueryClient(),
			{ ...noopTelemetry, recordError: record },
			unload.signal,
		);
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
	const settled = () => new Promise<void>((resolve) => setImmediate(resolve));
	const serve = (detail: string) =>
		window.dispatchEvent(new CustomEvent("remit:server-build", { detail }));
	const look = () => document.dispatchEvent(new Event("visibilitychange"));
	let unload: AbortController;

	const open = async (update: () => Promise<unknown>) => {
		Object.defineProperty(navigator, "serviceWorker", {
			configurable: true,
			value: Object.assign(new EventTarget(), {
				register: async () => Object.assign(new EventTarget(), { update }),
			}),
		});
		const queryClient = new QueryClient();
		await installPwaUpdateCoordinator(
			queryClient,
			noopTelemetry,
			unload.signal,
		);
		return queryClient;
	};

	beforeEach(() => {
		unload = new AbortController();
		Object.defineProperty(document, "visibilityState", {
			configurable: true,
			value: "visible",
		});
	});
	afterEach(() => {
		unload.abort();
		Reflect.deleteProperty(document, "visibilityState");
		if (original) Object.defineProperty(navigator, "serviceWorker", original);
		else Reflect.deleteProperty(navigator, "serviceWorker");
	});

	test("is asked for once, and again when the tab is looked at", async () => {
		const update = mock.fn(async () => undefined);
		const queryClient = await open(update);
		serve(APP_SHA);
		assert.equal(update.mock.callCount(), 0);
		serve("next-build");
		serve("next-build");
		assert.equal(update.mock.callCount(), 1);
		await settled();
		assert.equal(queryClient.isFetching(), 0);
		look();
		assert.equal(update.mock.callCount(), 2);
		serve("build-after-next");
		assert.equal(update.mock.callCount(), 3);
	});

	test("is given up after ten retries, until the server names another", async (t) => {
		t.mock.timers.enable({ apis: ["setTimeout"] });
		const update = mock.fn(async () => {
			throw new Error("Failed to fetch");
		});
		await open(update);
		serve("next-build");
		for (let retry = 0; retry < 12; retry++) {
			await settled();
			t.mock.timers.tick(30_000);
		}
		await settled();
		assert.equal(update.mock.callCount(), 11);
		look();
		serve("next-build");
		assert.equal(update.mock.callCount(), 11);
		serve("build-after-next");
		assert.equal(update.mock.callCount(), 12);
	});
});
