import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
	type Browser,
	type BrowserContext,
	chromium,
	type Locator,
	type Page,
	type Request,
	type Route,
} from "playwright";
import {
	OFFLINE_FORMAT,
	type Partition,
} from "../packages/web-client/src/lib/offline-store.ts";

const shellStatus =
	/Session verified|session unverified|Opening downloads|Restoring downloads|Storage used by this app|may be removed|Keep downloads on this device|Remove downloads|Verify your session to download mail|First-time offline sign-in|Persistent storage granted|Verify session \/ sign in|Could not save downloads/;
const initialImageRequests = [
	"https://tracking.invalid/pixel?token=one",
	"https://tracking.invalid/pixel?token=refused",
];

interface Controls {
	setSession(key: string, status?: number): void;
	/** The Better Auth session the online gate of a browser without downloads reads. */
	signIn(signedIn: boolean): void;
	queueReply(): void;
	contentRequests: string[];
	imageProxyRequests: string[];
	renewals: string[];
	setDown(how?: "silent" | 502): void;
	setLapsed(on: boolean): void;
	draftText(): string;
	slowImageRequested: Promise<void>;
	releaseSlowImage(): void;
	slowRequested: Promise<void>;
	releaseSlow(): void;
}

/** Page-level `/api` requests from now on, with the binding each carried. */
const observeApi = (page: Page) => {
	const observed: {
		method: string;
		pathname: string;
		binding?: string;
		request: Request;
	}[] = [];
	page.on("request", (request) => {
		const { pathname } = new URL(request.url());
		if (pathname.startsWith("/api/") && !request.serviceWorker())
			observed.push({
				method: request.method(),
				pathname,
				binding: request.headers()["x-remit-binding"],
				request,
			});
	});
	return observed;
};

export async function testBackgroundRefresh(
	origin: string,
	setMessages: (...messageIds: string[]) => void,
) {
	const tag = "remit-refresh";
	const context = await chromium.launchPersistentContext("", {
		channel: "chromium",
		args: ["--no-sandbox"],
	});
	try {
		await context.addInitScript(() => {
			localStorage.setItem("pwa-offline-test", "yes");
			localStorage.setItem("remit:offline", "yes");
		});
		const page = await context.newPage();
		const cdp = await context.newCDPSession(page);
		await cdp.send("Browser.setPermission", {
			permission: { name: "periodic-background-sync" },
			setting: "granted",
			origin,
		});
		const registrationId = new Promise<string>((resolve) => {
			cdp.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => {
				const registration = registrations.find(
					({ scopeURL }) => scopeURL === `${origin}/`,
				);
				if (registration) resolve(registration.registrationId);
			});
		});
		await cdp.send("ServiceWorker.enable");
		const workerReady = context.waitForEvent("serviceworker");
		await page.goto(`${origin}/downloads`);
		const worker = await workerReady;
		const waitForTag = (tab: Page, present: boolean) =>
			tab.waitForFunction(async (present) => {
				const { periodicSync } = await navigator.serviceWorker.ready;
				return (
					(await periodicSync!.getTags()).includes("remit-refresh") === present
				);
			}, present);
		await waitForTag(page, true);

		// CDP acknowledges dispatch before waitUntil settles.
		type TestWorker = typeof globalThis & {
			refreshResult: PromiseWithResolvers<string | undefined>;
		};
		await worker.evaluate(() => {
			const scope = globalThis as TestWorker;
			const waitUntil = ExtendableEvent.prototype.waitUntil;
			ExtendableEvent.prototype.waitUntil = function (work) {
				if (this.type === "periodicsync") {
					const { resolve } = scope.refreshResult;
					void work.then(
						() => resolve(undefined),
						(error: Error) => resolve(error.message),
					);
				}
				waitUntil.call(this, work);
			};
		});
		const run = async (hold?: {
			path: string;
			respond(route: Route): Promise<void>;
		}) => {
			const held = Promise.withResolvers<Route>();
			if (hold) {
				await context.route(origin + hold.path, (route) => {
					if (!route.request().serviceWorker()) return route.fallback();
					held.resolve(route);
				});
			}
			await worker.evaluate(() => {
				(globalThis as TestWorker).refreshResult = Promise.withResolvers();
			});
			await cdp.send("ServiceWorker.dispatchPeriodicSyncEvent", {
				origin,
				registrationId: await registrationId,
				tag,
			});
			if (hold) {
				await hold.respond(await held.promise);
				await context.unroute(origin + hold.path);
			}
			const error = await worker.evaluate(
				() => (globalThis as TestWorker).refreshResult.promise,
			);
			if (error !== undefined) throw new Error(error);
		};
		// The foreground inbox writes the record the first sync replaces.
		const inboxRecord = `api:${await page.evaluate(
			() => window.pwaTest.offline()!.state.partition!.generation,
		)}:/api/mailboxes/mbx-inbox/threads?order=desc`;
		const inboxRecords = async () =>
			(await readStore(page)).keys.filter((key) =>
				key.endsWith(":/api/mailboxes/mbx-inbox/threads?order=desc"),
			);
		await page.waitForFunction(() => !!navigator.serviceWorker.controller);
		setMessages("foreground-mail");
		const opened = observeApi(page);
		await page.goto(`${origin}/mail/mbx-inbox`);
		await savedReading(page, inboxRecord, "foreground-mail");
		// A non-reading SDK GET carries no binding.
		const config = opened.filter(
			({ method, pathname }) => method === "GET" && pathname === "/api/config",
		);
		assert.ok(config.length > 0);
		assert.deepEqual(
			config.map(({ binding }) => binding),
			config.map(() => undefined),
		);
		assert.deepEqual(await inboxRecords(), [inboxRecord]);
		await page.goto(`${origin}/downloads`);
		await page.waitForFunction(() => window.pwaTest.offline()?.state.partition);

		setMessages("refresh-mail");
		await run();
		assert.deepEqual(
			await inboxRecords(),
			[inboxRecord],
			"the background inbox request has the foreground key",
		);
		const synced = (await readStore(page, inboxRecord)).reading?.body;
		assert.match(synced ?? "", /refresh-mail/);
		assert.doesNotMatch(synced ?? "", /foreground-mail/);
		setMessages("missing-mail", "next-mail", "described-mail");
		await run();
		assert.deepEqual(
			await page.evaluate(async () =>
				Promise.all(
					["missing-mail", "next-mail", "described-mail"].map(
						async (messageId) =>
							!!(await caches.match(`/content/${messageId}/html`)),
					),
				),
			),
			[false, true, false],
			"a 404 leaves the next body downloadable, and a described one is not asked for",
		);
		await context.setOffline(true);
		await page.goto(`${origin}/downloads/described-mail`);
		await page
			.frameLocator('iframe[title="Email content"]')
			.getByText("Body that came with its description")
			.waitFor();
		await context.setOffline(false);
		await page.goto(`${origin}/downloads`);
		await page.waitForFunction(() => window.pwaTest.offline()?.state.partition);
		const before401 = (await readStore(page, inboxRecord)).reading?.body;
		await run({
			path: "/api/session",
			async respond(route) {
				assert.equal(
					await route.request().headerValue("X-Requested-With"),
					"XMLHttpRequest",
				);
				await route.fulfill({ status: 401 });
			},
		});
		await waitForTag(page, false);
		assert.equal((await readStore(page, inboxRecord)).reading?.body, before401);

		// The page never writes or reads a query snapshot; after opening the
		// inbox and a thread online, an offline reload reads both from the worker.
		await page.addInitScript(() => {
			const touched: string[] = [];
			(window as Window & { queryRecords?: string[] }).queryRecords = touched;
			const { put, get } = IDBObjectStore.prototype;
			IDBObjectStore.prototype.put = function (value, key) {
				if (String(key).startsWith("queries:")) touched.push(`put ${key}`);
				return put.call(this, value, key);
			};
			IDBObjectStore.prototype.get = function (key) {
				if (String(key).startsWith("queries:")) touched.push(`get ${key}`);
				return get.call(this, key);
			};
		});
		const queryRecords = () =>
			page.evaluate(
				() => (window as Window & { queryRecords?: string[] }).queryRecords,
			);
		setMessages("refresh-mail");
		const inboxRow = page.getByText("Quarterly report").first();
		const body = page
			.frameLocator('iframe[title="Email content"]')
			.getByText("Background downloaded body");
		await page.goto(`${origin}/mail/mbx-inbox`);
		await inboxRow.waitFor();
		assert.deepEqual(await queryRecords(), []);
		await page.goto(`${origin}/mail/mbx-inbox/thread-1/refresh-mail`);
		await body.waitFor();
		assert.deepEqual(await queryRecords(), []);
		await savedReading(
			page,
			inboxRecord.replace(
				"/api/mailboxes/mbx-inbox/threads?order=desc",
				"/api/sidebar?continuationToken=folders",
			),
			"INBOX",
		);
		await context.setOffline(true);
		await page.reload();
		await body.waitFor();
		await page.getByRole("link", { name: /Saved label/ }).waitFor();
		assert.deepEqual(await queryRecords(), []);
		await page.goto(`${origin}/mail/mbx-inbox`);
		await inboxRow.waitFor();
		await context.setOffline(false);
		await page.goto(`${origin}/downloads`);
		await waitForTag(page, true);

		const peer = await context.newPage();
		await peer.goto(`${origin}/settings/advanced`);
		await peer.waitForFunction(() => window.pwaTest.offline()?.state.partition);
		setMessages("late-mail");
		// The opt-out lives beside the choice; a refresh already running
		// finishes its one batch, and the unregistered sync stops the next.
		await run({
			path: "/api/messages/late-mail",
			async respond(route) {
				await peer
					.getByRole("button", { name: "Turn off background refresh" })
					.click();
				await peer.getByText("Background refresh is off").waitFor();
				await route.continue();
			},
		});
		await waitForTag(peer, false);
		console.log(
			"Chromium background refresh OK: offline reload of inbox, thread and body, no query snapshot, 404 then 200, 401 and opt-out.",
		);
	} finally {
		await context.close();
	}
}

const imagesReady = async (page: Page) =>
	page.waitForFunction(() => {
		const frame = document.querySelector<HTMLIFrameElement>(
			'iframe[title="Email content"]',
		)?.contentDocument;
		const images =
			frame?.querySelectorAll<HTMLImageElement>("img.inline-content");
		return (
			images?.length === 2 &&
			[...images].every(
				(image) =>
					image.src.startsWith("blob:") &&
					image.complete &&
					image.naturalWidth === 1,
			)
		);
	});
const remoteImageReady = async (page: Page) =>
	page.waitForFunction(() => {
		const image = document
			.querySelector<HTMLIFrameElement>('iframe[title="Email content"]')
			?.contentDocument?.querySelector<HTMLImageElement>(
				'img[alt="remote image"]',
			);
		return (
			image?.src.startsWith("blob:") &&
			image.complete &&
			image.naturalWidth === 1
		);
	});
/**
 * Waits until the app has had no query under way for 500 ms. One that reaches
 * the server after the session lapsed renews it before the test has typed.
 */
const queriesQuiet = (page: Page) =>
	page.waitForFunction(() => {
		const scope = window as Window & { quietSince?: number };
		if (window.pwaTest.queryClient?.isFetching() !== 0)
			scope.quietSince = undefined;
		else scope.quietSince ??= performance.now();
		return (
			scope.quietSince !== undefined &&
			performance.now() - scope.quietSince > 500
		);
	});
const recordOfflineReports = (page: Page) =>
	page.evaluate(() => {
		const reports: string[] = [];
		window.pwaTest.offlineReports = reports;
		const runtime = window.pwaTest.offline()!;
		const { report } = runtime;
		runtime.report = (error) => {
			reports.push((error as Error).message);
			report(error);
		};
	});
const attachment = async (
	page: Page,
	name = "report.pdf",
	bytes = "Offline attachment bytes\n",
) => {
	const downloaded = page.waitForEvent("download");
	await page
		.getByRole("button", { name: `Download ${name}`, exact: true })
		.click();
	const download = await downloaded;
	assert.equal(download.suggestedFilename(), name);
	const path = await download.path();
	assert.ok(path);
	assert.equal(readFileSync(path, "utf8"), bytes);
};
const contentCache = (partition: Partition) =>
	`remit-content-v${partition.format}-${encodeURIComponent(partition.key)}-${partition.generation}`;
/** The error beacon as the network sees it: each report body. */
type ClientError = Record<string, unknown>;
const isClientError = (request: Request) =>
	new URL(request.url()).pathname === "/api/client-errors" &&
	!request.serviceWorker();
const watchClientErrors = (context: BrowserContext, sent: ClientError[]) =>
	context.on("request", (request) => {
		if (isClientError(request)) sent.push(request.postDataJSON());
	});
const nextClientError = (context: BrowserContext) =>
	context.waitForEvent("request", isClientError);
const seedStore = (
	page: Page,
	records: [string, unknown][],
	cache: string,
): Promise<void> =>
	page.evaluate(
		async ({ records, cache }) => {
			const request = indexedDB.open("remit-offline", 1);
			request.onupgradeneeded = () => request.result.createObjectStore("data");
			const db = await new Promise<IDBDatabase>((resolve, reject) => {
				request.onsuccess = () => resolve(request.result);
				request.onerror = () => reject(request.error);
			});
			try {
				await new Promise<void>((resolve, reject) => {
					const tx = db.transaction("data", "readwrite");
					for (const [key, value] of records)
						tx.objectStore("data").put(value, key);
					tx.oncomplete = () => resolve();
					tx.onerror = () => reject(tx.error);
				});
			} finally {
				db.close();
			}
			await (await caches.open(cache)).put(
				"/content/seeded",
				new Response("Seeded mail"),
			);
		},
		{ records, cache },
	);
/**
 * Every persisted record, read in one transaction, beside the cache names,
 * with the worker's saved reading under `readingKey` when one is named.
 */
const readStore = (page: Page, readingKey?: string) =>
	page.evaluate(async (readingKey) => {
		const request = indexedDB.open("remit-offline", 1);
		const db = await new Promise<IDBDatabase>((resolve, reject) => {
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
		try {
			const read = await new Promise<{
				keys: string[];
				partition?: Partition;
				refreshOff?: boolean;
				reading?: { body: string; type: string };
			}>((resolve, reject) => {
				const tx = db.transaction("data", "readonly");
				const data = tx.objectStore("data");
				const keys = data.getAllKeys();
				const partition = data.get("partition");
				const refreshOff = data.get("refresh-off");
				const reading = readingKey ? data.get(readingKey) : undefined;
				tx.oncomplete = () =>
					resolve({
						keys: keys.result.map(String),
						partition: partition.result,
						refreshOff: refreshOff.result,
						reading: reading?.result,
					});
				tx.onerror = () => reject(tx.error);
			});
			return {
				...read,
				caches: await caches.keys(),
				memory: window.pwaTest.offline()?.state.partition,
			};
		} finally {
			db.close();
		}
	}, readingKey);
/** Reads the store every 100 ms, for up to 10 s, until the save under `key` contains `text`. */
const savedReading = async (page: Page, key: string, text: string) => {
	const deadline = Date.now() + 10_000;
	let body: string | undefined;
	while (Date.now() < deadline) {
		body = (await readStore(page, key)).reading?.body;
		if (body?.includes(text)) return;
		await page.waitForTimeout(100);
	}
	assert.fail(`${key} never contained ${text}; last body read: ${body}`);
};
/** Records each mail part once the transaction that writes its key completes. */
const recordPartSaves = (context: BrowserContext) =>
	context.addInitScript(() => {
		const saved: string[] = [];
		window.savedPartKeys = saved;
		const { put } = IDBObjectStore.prototype;
		IDBObjectStore.prototype.put = function (value, key) {
			if (String(key).startsWith("part:"))
				this.transaction.addEventListener("complete", () => {
					saved.push(String(key));
				});
			return put.call(this, value, key);
		};
	});
/** Waits for this document to save the parts, then checks the store holds them. */
const savedParts = async (page: Page, ...paths: string[]) => {
	const generation = await page.evaluate(
		() => window.pwaTest.offline()!.state.partition!.generation,
	);
	const { origin } = new URL(page.url());
	const keys = paths.map((path) => `part:${generation}:${origin}${path}`);
	await page.waitForFunction(
		(keys) => keys.every((key) => window.savedPartKeys?.includes(key)),
		keys,
	);
	const stored = (await readStore(page)).keys;
	assert.deepEqual(
		keys.filter((key) => !stored.includes(key)),
		[],
	);
};
const priorRecords = (prior: Partition): [string, unknown][] => [
	["partition", prior],
	[`api:${prior.generation}:/api/mailboxes`, { body: "[]" }],
	[`part:${prior.generation}:/content/prior`, { mime: "text/plain" }],
	[`external-image:${prior.generation}:x`, "image bytes"],
	["refresh-off", true],
];
const assertUpgraded = async (page: Page, prior: Partition) => {
	const { keys, partition, caches, memory } = await readStore(page);
	assert.deepEqual(
		keys.filter((key) => key.includes(prior.generation)),
		[],
	);
	assert.equal(
		await page.evaluate(() =>
			localStorage.getItem("remit:background-refresh-off"),
		),
		"true",
	);
	assert.equal(partition?.format, OFFLINE_FORMAT);
	assert.notEqual(partition?.generation, prior.generation);
	assert.deepEqual(
		caches.filter((name) => name.includes(prior.generation)),
		[],
	);
	assert.deepEqual(memory, partition);
};
export async function testOfflineReading(
	origin: string,
	controls: Controls,
): Promise<void> {
	const profile = mkdtempSync(join(tmpdir(), "remit-offline-profile-"));
	const clientErrors: ClientError[] = [];
	const contentFailures = () =>
		clientErrors.filter(({ kind }) => kind === "offlineContent");
	const launch = async (offline = false) => {
		const context = await chromium.launchPersistentContext(profile, {
			headless: true,
			channel: "chromium",
			args: ["--no-sandbox"],
			offline,
			serviceWorkers: "allow",
			acceptDownloads: true,
		});
		watchClientErrors(context, clientErrors);
		await recordPartSaves(context);
		return context;
	};
	let context = await launch();
	try {
		let page = await context.newPage();
		await page.addInitScript(() => {
			Object.defineProperty(navigator.storage, "persist", {
				async value() {
					document.documentElement.dataset.persistCalls = String(
						Number(document.documentElement.dataset.persistCalls ?? 0) + 1,
					);
					return true;
				},
			});
			const estimate = navigator.storage.estimate.bind(navigator.storage);
			Object.defineProperty(navigator.storage, "estimate", {
				async value() {
					const count =
						Number(document.documentElement.dataset.estimateCalls ?? 0) + 1;
					document.documentElement.dataset.estimateCalls = String(count);
					return count === 1 ? { usage: 0, quota: 10737418240 } : estimate();
				},
			});
			localStorage.setItem("pwa-offline-test", "yes");
			localStorage.setItem("remit:offline", "yes");
			localStorage.setItem("pwa-auth", "better");
		});
		let tracking = 0;
		context.on("request", (request) => {
			if (request.url().includes("tracking.invalid")) tracking++;
		});
		// A stored partition of an older format is wiped at startup and the app opens.
		const recovery = await context.newPage();
		await recovery.goto(`${origin}/settings/advanced`);
		const prior: Partition = {
			key: "tenant-a",
			generation: "prior-generation",
			format: OFFLINE_FORMAT - 1,
		};
		// The browser answered Yes before its downloads were seeded.
		await recovery.evaluate(() => {
			localStorage.setItem("pwa-offline-test", "yes");
			localStorage.setItem("remit:offline", "yes");
		});
		await seedStore(recovery, priorRecords(prior), contentCache(prior));
		const sessionUrl = `${origin}/api/session`;
		const releaseBoot = Promise.withResolvers<void>();
		let sessionRequests = 0;
		await recovery.route(sessionUrl, async (route) => {
			if (++sessionRequests === 1) await releaseBoot.promise;
			await route.continue();
		});
		const bootRequest = recovery.waitForRequest(sessionUrl);
		await recovery.reload();
		await bootRequest;
		assert.equal(
			await recovery.evaluate(() => window.pwaTest.offline()?.state.partition),
			undefined,
		);
		await recovery
			.getByRole("checkbox", { name: /Make email available offline/ })
			.waitFor();
		assert.equal(sessionRequests, 1);
		const bootResponse = recovery.waitForResponse(sessionUrl);
		releaseBoot.resolve();
		assert.equal((await bootResponse).status(), 200);
		await recovery.waitForFunction(
			() => !!window.pwaTest?.offline()?.state.partition,
		);
		await assertUpgraded(recovery, prior);
		await recovery.close();
		// A newer format is left untouched behind the existing startup error.
		const newer = await context.newPage();
		await newer.goto(`${origin}/settings/advanced`);
		await newer.waitForFunction(
			() => !!window.pwaTest?.offline()?.state.partition,
		);
		const future: Partition = {
			key: "tenant-a",
			generation: "newer-generation",
			format: OFFLINE_FORMAT + 1,
		};
		await seedStore(
			newer,
			[
				["partition", future],
				[`api:${future.generation}:/api/mailboxes`, { newer: true }],
			],
			contentCache(future),
		);
		const seeded = await readStore(newer);
		await newer.reload();
		await newer
			.getByRole("alert")
			.filter({ hasText: "Downloaded mail could not be opened" })
			.waitFor();
		const opened = await readStore(newer);
		assert.deepEqual(
			[opened.keys, opened.partition, opened.caches],
			[seeded.keys, seeded.partition, seeded.caches],
		);
		const seededCache = await newer.evaluate(
			async (cache) =>
				(await (await caches.open(cache)).match("/content/seeded"))?.text(),
			contentCache(future),
		);
		assert.equal(seededCache, "Seeded mail");
		await Promise.all([
			newer.waitForEvent("load"),
			newer
				.getByRole("button", {
					name: "Remove downloads and reload",
					exact: true,
				})
				.click(),
		]);
		await newer.waitForFunction(
			() => !!window.pwaTest?.offline()?.state.partition,
		);
		await newer.close();
		const installed = await context.newPage();
		await installed.addInitScript(() => {
			localStorage.setItem("pwa-offline-test", "yes");
			localStorage.setItem("remit:offline", "yes");
			const matchMedia = window.matchMedia.bind(window);
			window.matchMedia = (query) =>
				query === "(display-mode: standalone)"
					? Object.defineProperty(matchMedia(query), "matches", { value: true })
					: matchMedia(query);
			Object.defineProperty(navigator.storage, "persist", {
				async value() {
					document.documentElement.dataset.persistCalls = "1";
					return true;
				},
			});
		});
		await installed.goto(`${origin}/settings/advanced`);
		await installed.waitForFunction(
			() => document.documentElement.dataset.persistCalls === "1",
		);
		await installed.close();
		await page.goto(`${origin}/downloads/old-mail`);
		await page.waitForFunction(
			() =>
				!!navigator.serviceWorker.controller &&
				!!window.pwaTest.offline()?.state.partition,
		);
		await savedParts(
			page,
			"/content/old-mail/html",
			"/content/old-mail/inline-a",
			"/content/old-mail/inline-b",
		);
		const describeAnswer = page.waitForResponse(
			(response) =>
				response.request().method() === "GET" &&
				new URL(response.url()).pathname === "/api/messages/old-mail" &&
				response.status() === 200,
		);
		await page.reload();
		await page.getByRole("heading", { name: "Old retained mail" }).waitFor();
		const current = (await readStore(page)).partition;
		assert.ok(current);
		// The page binds its describe GET to the local partition, and the real
		// worker claims it and marks it checked.
		const describe = await describeAnswer;
		const { key, generation } = current;
		assert.deepEqual(
			JSON.parse((await describe.request().allHeaders())["x-remit-binding"]),
			{ key, generation },
		);
		assert.equal((await describe.allHeaders())["x-remit-binding"], "checked");
		await savedReading(
			page,
			`api:${current.generation}:/api/messages/old-mail`,
			"Old retained mail",
		);
		await imagesReady(page);
		await attachment(page);
		await savedParts(page, "/content/old-mail/attachment");
		assert.doesNotMatch(await page.locator("body").innerText(), shellStatus);
		assert.deepEqual(
			await page.evaluate(() => window.pwaTest.offline()?.state.partition),
			current,
			"signed URL repair preserves the local partition",
		);
		assert.equal(
			controls.contentRequests.filter((path) => path.endsWith("/attachment"))
				.length,
			2,
			"expired signature is repaired by re-describing",
		);
		assert.equal(
			controls.contentRequests.some((path) => path.endsWith("/unused")),
			false,
			"unreferenced CIDs are not fetched",
		);
		await page.waitForFunction(
			() =>
				Number(document.documentElement.dataset.estimateCalls) > 1 &&
				(window.pwaTest.offline()?.state.usage ?? 0) > 0,
		);
		assert.equal(
			await page.evaluate(() => document.documentElement.dataset.persistCalls),
			"1",
			"first successful save requests persistence once",
		);
		assert.equal(tracking, 0, "remote tracking images remain blocked");
		assert.deepEqual(
			controls.imageProxyRequests,
			[],
			"blocked images never reach the proxy",
		);
		await recordOfflineReports(page);
		await page.getByRole("button", { name: "Load once", exact: true }).click();
		await remoteImageReady(page);
		assert.deepEqual(
			controls.imageProxyRequests.toSorted(),
			initialImageRequests,
		);
		const refusedSrc = await page
			.frameLocator('iframe[title="Email content"]')
			.locator('img[alt="refused image"]')
			.getAttribute("src");
		assert.ok(refusedSrc);
		assert.match(refusedSrc, /^data:image\//);
		assert.deepEqual(
			await page.evaluate(() => window.pwaTest.offlineReports),
			[],
			"a refused image must not report a download failure",
		);
		assert.equal(
			await page.getByTestId("message-body-error-banner").count(),
			0,
		);
		assert.equal(tracking, 0, "permitted images use only the POST proxy");
		// A no-store part is not saved, but it still opens and downloads online.
		await page.goto(`${origin}/downloads/unsaved-mail`);
		await page
			.frameLocator('iframe[title="Email content"]')
			.getByText("Body that is never saved")
			.waitFor();
		await attachment(page, "unsaved.pdf", "Unsaved attachment bytes\n");
		await page.goto(`${origin}/downloads/new-mail`);
		await page.getByRole("heading", { name: "New list page" }).waitFor();
		await page.evaluate(() => localStorage.setItem("pwa-auth", "cognito"));
		await context.close();
		// A real Chromium process restart, with only its durable profile retained.
		context = await launch(true);
		page = await context.newPage();
		await page.goto(`${origin}/downloads/old-mail`);
		await page
			.locator('[data-identity-context="mounted"]')
			.waitFor({ state: "attached" });
		await page
			.locator('[data-account-probe="signed-out"]')
			.waitFor({ state: "attached" });
		assert.equal(
			await page.locator("[data-online-gate]").count(),
			0,
			"Cognito context stays mounted without its sign-in gate",
		);
		await page.getByRole("heading", { name: "Old retained mail" }).waitFor();
		await imagesReady(page);
		await page.getByRole("button", { name: "Load once", exact: true }).click();
		await remoteImageReady(page);
		assert.deepEqual(
			controls.imageProxyRequests.toSorted(),
			initialImageRequests,
			"a process restart recreates object URLs from saved bytes without a POST",
		);
		await attachment(page);
		const cached = await page.evaluate(async () => {
			const names = (await caches.keys()).filter((name) =>
				name.startsWith("remit-content-"),
			);
			const response = await (await caches.open(names[0])).match(
				`${location.origin}/content/old-mail/html`,
			);
			return {
				csp: response?.headers.get("Content-Security-Policy"),
				mime: response?.headers.get("Content-Type"),
			};
		});
		assert.deepEqual(cached, { csp: "sandbox", mime: "text/html" });
		assert.doesNotMatch(await page.locator("body").innerText(), shellStatus);
		// The no-store part was never saved, so neither it nor its file opens offline.
		await page.goto(`${origin}/downloads/unsaved-mail`);
		await page.getByText("No connection", { exact: true }).waitFor();
		await page
			.getByRole("button", { name: "Download unsaved.pdf", exact: true })
			.click();
		await page.getByText("Couldn't download this attachment").waitFor();
		// Better Auth's online-only gate must also stay out of an offline restart.
		await page.evaluate(() => localStorage.setItem("pwa-auth", "better"));
		await context.close();
		context = await launch(true);
		page = await context.newPage();
		await page.goto(`${origin}/downloads/old-mail`);
		await imagesReady(page);
		assert.equal(await page.locator("[data-online-gate]").count(), 0);
		await context.setOffline(false);
		// The browser is online and the server is down: the saved mail opens too, and
		// the page hears by itself that the server is back.
		for (const how of ["silent", 502] as const) {
			controls.setDown(how);
			await page.goto(`${origin}/downloads/old-mail`);
			await page.getByRole("heading", { name: "Old retained mail" }).waitFor();
			assert.doesNotMatch(await page.locator("body").innerText(), /Couldn't/);
			const answered = page.waitForResponse(
				(response) => response.url().endsWith("/api/session") && response.ok(),
			);
			controls.setDown();
			await answered;
		}
		// Access lapses while composing: one renewal, no
		// notice, and the typed text is back in the composer and on the server.
		await page.evaluate(() => localStorage.setItem("pwa-renew", "yes"));
		await page.goto(`${origin}/mail/outbox/compose/draft-one`);
		// Edit the draft once it has loaded, or the load writes over the edit.
		await page.waitForFunction(
			() =>
				!!document.querySelector<HTMLInputElement>("[data-subject-field]")
					?.value,
		);
		const body = '[data-testid="compose-body-plain"], [contenteditable="true"]';
		const bodyText = () =>
			page.evaluate((selector) => {
				const editor = document.querySelector(selector);
				return editor instanceof HTMLTextAreaElement
					? editor.value
					: (editor?.textContent ?? "");
			}, body);
		await page.evaluate(() => window.pwaTest.checkSession());
		await queriesQuiet(page);
		controls.setLapsed(true);
		await page.locator(body).first().click();
		await page.keyboard.type(" Typed while the session lapsed.");
		const renewal = page.waitForRequest(/\/auth\/renew/);
		await page.waitForRequest(
			(request) =>
				request.url().endsWith("/api/outbox/draft-one") &&
				request.method() === "PATCH",
		);
		await renewal;
		const saved = page.waitForResponse(
			(response) =>
				response.url().endsWith("/api/outbox/draft-one") &&
				response.request().method() === "PATCH",
		);
		await Promise.all([
			saved,
			page.waitForFunction(() => !!window.pwaTest?.offline()?.state.partition),
		]);
		assert.deepEqual(controls.renewals, ["/auth/renew"]);
		assert.equal(await page.getByRole("alertdialog").count(), 0);
		assert.match(await bodyText(), /Typed while the session lapsed\./);
		assert.match(controls.draftText(), /Typed while the session lapsed\./);
		// The same lapse in a browser that answered No: no runtime, one
		// renewal, no notice, and the text is back and saved. Without
		// downloads the app sits behind the online gate, which needs a session.
		controls.signIn(true);
		await page.evaluate(() => {
			localStorage.setItem("remit:offline", "no");
			sessionStorage.removeItem("pwa-renewed");
		});

		await page.goto(`${origin}/mail/outbox/compose/draft-one`);
		await page.waitForFunction(
			() =>
				!!document.querySelector<HTMLInputElement>("[data-subject-field]")
					?.value,
		);
		assert.equal(await page.evaluate(() => !!window.pwaTest.offline()), false);
		await page.evaluate(() => window.pwaTest.checkSession());
		await queriesQuiet(page);
		controls.setLapsed(true);
		await page.locator(body).first().click();
		await page.keyboard.type(" Typed in a No browser.");
		const renewedNo = page.waitForRequest(/\/auth\/renew/);
		await page.waitForRequest(
			(request) =>
				request.url().endsWith("/api/outbox/draft-one") &&
				request.method() === "PATCH",
		);
		await renewedNo;
		await page.waitForResponse(
			(response) =>
				response.url().endsWith("/api/outbox/draft-one") &&
				response.request().method() === "PATCH",
		);
		assert.deepEqual(controls.renewals, ["/auth/renew", "/auth/renew"]);
		assert.equal(await page.getByRole("alertdialog").count(), 0);
		assert.match(await bodyText(), /Typed in a No browser\./);
		assert.match(controls.draftText(), /Typed in a No browser\./);
		await page.evaluate(() => localStorage.setItem("remit:offline", "yes"));
		controls.signIn(false);
		await page.evaluate(() => localStorage.removeItem("pwa-renew"));
		await page.goto(origin + "/downloads/old-mail");
		await imagesReady(page);
		await recordOfflineReports(page);
		const lookupReport = nextClientError(context);
		const readFailures = await page.evaluate(async () => {
			const runtime = window.pwaTest.offline();
			if (!runtime) throw new Error("Offline runtime did not start");
			const match = CacheStorage.prototype.match;
			const get = IDBObjectStore.prototype.get;
			CacheStorage.prototype.match = async () => {
				throw new DOMException("Cache read failed", "UnknownError");
			};
			IDBObjectStore.prototype.get = function (key) {
				if (String(key).startsWith("external-image:"))
					throw new DOMException("Image read failed", "UnknownError");
				return get.call(this, key);
			};
			try {
				const content = await runtime
					.content("/content/old-mail/html", "text/html", () =>
						fetch("/content/old-mail/html"),
					)
					.catch((error: Error) => error.message);
				const image = await runtime
					.externalImage(
						"/api/image-proxy",
						"https://tracking.invalid/pixel?token=one",
					)
					.catch((error: Error) => error.message);
				return [content, image];
			} finally {
				CacheStorage.prototype.match = match;
				IDBObjectStore.prototype.get = get;
			}
		});
		assert.deepEqual(readFailures, ["Cache read failed", "Image read failed"]);
		// The failed lookup of a downloaded part reports; the failed image read does not.
		await lookupReport;
		assert.deepEqual(
			contentFailures().map(({ route, status }) => ({ route, status })),
			[{ route: "/downloads/$messageId", status: undefined }],
		);
		// A cache hit whose body fails while the mail-part reader consumes it.
		const bodyReport = nextClientError(context);
		await page.evaluate(async () => {
			const match = CacheStorage.prototype.match;
			CacheStorage.prototype.match = async function (request, options) {
				const hit = await match.call(this, request, options);
				if (!hit || !String(request).includes("/content/old-mail/")) return hit;
				CacheStorage.prototype.match = match;
				const failing = new ReadableStream({
					pull(controller) {
						controller.error(
							new DOMException("Body read failed", "NotReadableError"),
						);
					},
				});
				return new Response(failing, { headers: hit.headers });
			};
			await window.pwaTest.queryClient?.refetchQueries({
				type: "active",
				queryKey: ["messages"],
			});
		});
		await bodyReport;
		assert.equal(contentFailures().length, 2);
		const imageQuotaFailure = await page.evaluate(async () => {
			const runtime = window.pwaTest.offline()!;
			const put = IDBObjectStore.prototype.put;
			IDBObjectStore.prototype.put = function (value, key) {
				if (String(key).startsWith("external-image:"))
					throw new DOMException("Image quota exceeded", "QuotaExceededError");
				return put.call(this, value, key);
			};
			try {
				return await runtime
					.externalImage(
						"/api/image-proxy",
						"https://tracking.invalid/pixel?token=quota",
					)
					.then(
						() => "unexpected success",
						(error: Error) => error.message,
					);
			} finally {
				IDBObjectStore.prototype.put = put;
			}
		});
		assert.match(imageQuotaFailure, /Image quota exceeded/);
		await page
			.getByRole("alert")
			.filter({ hasText: "Image quota exceeded" })
			.waitFor();
		const retainedImage = await page.evaluate(async () => {
			const runtime = window.pwaTest.offline()!;
			const bytes = await runtime.externalImage(
				"/api/image-proxy",
				"https://tracking.invalid/pixel?token=one",
			);
			return { type: bytes.type, size: bytes.size };
		});
		assert.equal(retainedImage.type, "image/png");
		assert.ok(
			retainedImage.size > 0,
			"failed admission/write leaves previously saved image bytes intact",
		);
		assert.deepEqual(
			controls.imageProxyRequests.toSorted(),
			[
				...initialImageRequests,
				"https://tracking.invalid/pixel?token=quota",
			].sort(),
			"destination queries identify distinct records",
		);
		// Hold the actual Cache API write, leaving all browser stores real: the
		// part opens meanwhile, and the write's later failure reports.
		await page.evaluate(() => {
			const { put } = Cache.prototype;
			const held = Promise.withResolvers<void>();
			const save = {
				started: false,
				fail() {
					Cache.prototype.put = put;
					held.reject(
						new DOMException("Cache quota exceeded", "QuotaExceededError"),
					);
				},
			};
			window.pwaTest.heldSave = save;
			Cache.prototype.put = () => {
				save.started = true;
				return held.promise;
			};
			void window.pwaTest
				.offline()!
				.content("/content/probe/quota", "text/plain", () =>
					fetch("/content/probe/quota"),
				)
				.then((response) => response.text())
				.then((body) => {
					window.pwaTest.openedBody = body;
				});
		});
		try {
			await page.waitForFunction(() => window.pwaTest.heldSave?.started);
			await page.waitForFunction(
				() => window.pwaTest.openedBody === "Quota probe",
			);
		} finally {
			await page.evaluate(() => window.pwaTest.heldSave?.fail());
		}
		await page
			.getByRole("alert")
			.filter({ hasText: "Cache quota exceeded" })
			.waitFor();
		assert.deepEqual(
			await page.evaluate(() => window.pwaTest.offlineReports),
			[
				"Cache read failed",
				"Image read failed",
				"Image quota exceeded",
				"Cache quota exceeded",
			],
			"each storage read or write failure reports exactly once",
		);
		await page.goto(`${origin}/settings/advanced`);
		await page
			.getByRole("button", { name: "Remove downloads", exact: true })
			.waitFor();
		await Promise.all([
			page.waitForEvent("load"),
			page
				.getByRole("button", { name: "Remove downloads", exact: true })
				.click(),
		]);
		await page.waitForFunction(
			() => !!window.pwaTest?.offline()?.state.partition,
		);
		await page.goto(`${origin}/downloads/old-mail`);
		await imagesReady(page);
		// A different tenant ends this session and removes the previous tenant's mail.
		controls.setSession("tenant-b");
		const signedOut = page.waitForURL(origin + "/sign-in");
		await page.evaluate(() => void window.pwaTest.checkSession());
		await signedOut;
		await wiped(page);
		controls.signIn(true);
		await page.evaluate(() => {
			localStorage.setItem("pwa-offline-test", "yes");
			localStorage.setItem("pwa-auth", "better");
			localStorage.setItem("remit:offline", "yes");
		});
		// The failed Cache write and image reads since then said nothing.
		assert.equal(contentFailures().length, 2);

		// Delivery raises the inbox's highest UID, which refreshes the open thread.
		await page.goto(
			`${origin}/mail/inbox/old-category-thread/old-category-mail`,
		);
		await page
			.getByRole("heading", { name: "Old category mail", exact: true })
			.waitFor();
		const replyCard = page
			.getByTestId("conversation-messages")
			.locator(":scope > div")
			.filter({ has: page.getByText("Reply sender", { exact: true }) });
		const reply = replyCard.getByText("Reply sender", { exact: true });
		assert.equal(await reply.count(), 0);
		// The first round sees the inbox as it was before the reply.
		await page.waitForRequest(
			(request) =>
				request.method() === "POST" &&
				request.url().endsWith("/api/accounts/acc-1/sync"),
			{ timeout: 75_000 },
		);
		controls.queueReply();
		await reply.click({ timeout: 75_000 });
		const replyBody = (card: Locator) =>
			card
				.frameLocator('iframe[title="Email content"]')
				.getByText("Body of the reply delivered while reading", {
					exact: true,
				});
		await replyBody(replyCard).waitFor();
		const replyGeneration = await page.evaluate(
			() => window.pwaTest.offline()!.state.partition!.generation,
		);
		await savedReading(
			page,
			`api:${replyGeneration}:/api/messages/reply-mail`,
			"Reply delivered while reading",
		);
		await savedParts(page, "/content/reply-mail/html");

		await context.close();
		context = await launch(true);
		page = await context.newPage();
		await page.goto(`${origin}/downloads/reply-mail`);
		await replyBody(page.getByRole("article")).waitFor();
		console.log(
			"Offline consumer OK: process restarts, a reply delivered to an open thread, both auth contexts, CID and attachment bytes, quota failures, tenant changes and cross-tab sign-out.",
		);
	} finally {
		controls.releaseSlowImage();
		controls.releaseSlow();
		await context.close();
		rmSync(profile, { recursive: true, force: true });
	}
}

/** What a browser keeps for offline reading: database names, mail caches and persist() calls. */
const stored = (page: Page) =>
	page.evaluate(async () => ({
		databases: (await indexedDB.databases()).map(({ name }) => name),
		caches: (await caches.keys()).filter(
			(name) => !name.startsWith("remit-shell-"),
		),
		persist: localStorage.getItem("persist-calls"),
	}));
const nothingStored = { databases: [], caches: [], persist: null };
const wiped = async (page: Page) => {
	const { databases, caches } = await stored(page);
	assert.deepEqual({ databases, caches }, { databases: [], caches: [] });
};
/** Reads a downloaded message until both stores hold it. */
const download = async (page: Page, origin: string) => {
	await page.goto(`${origin}/downloads/old-mail`);
	await page
		.frameLocator('iframe[title="Email content"]')
		.getByText("Old downloaded body", { exact: true })
		.waitFor();
	await page.waitForFunction(async () => {
		for (const name of await caches.keys())
			if (
				name.startsWith("remit-content-") &&
				(await (await caches.open(name)).keys()).length > 0
			)
				return true;
		return false;
	});
	await page.waitForFunction(async () =>
		(await indexedDB.databases()).some(({ name }) => name === "remit-offline"),
	);
};

export interface ChoiceServer {
	signIn(signedIn: boolean): void;
	signOuts(): number;
	serveNext(next: boolean): void;
}

export async function testOfflineChoice(
	browser: Browser,
	origin: string,
	server: ChoiceServer,
): Promise<void> {
	const question = "Do you want Remit to make your email available offline?";
	const message = `${origin}/mail/inbox/old-category-thread/old-category-mail`;
	const open = async (context: BrowserContext, url: string) => {
		const page = await context.newPage();
		await page.goto(url);
		return page;
	};
	const launch = async () => {
		const context = await browser.newContext({ serviceWorkers: "allow" });
		await context.addInitScript(() => {
			localStorage.setItem("pwa-offline-test", "yes");
			localStorage.setItem("pwa-auth", "better");
			Object.defineProperty(navigator.storage, "persist", {
				async value() {
					localStorage.setItem(
						"persist-calls",
						String(Number(localStorage.getItem("persist-calls") ?? 0) + 1),
					);
					return true;
				},
			});
		});
		return context;
	};
	const choice = (page: Page) =>
		page.evaluate(() => localStorage.getItem("remit:offline"));
	const verified = (page: Page) =>
		page.waitForFunction(() => !!window.pwaTest?.offline()?.state.partition);
	const answer = (page: Page, name: "Yes" | "No") =>
		Promise.all([
			page.waitForEvent("load"),
			page.getByRole("button", { name, exact: true }).click(),
		]);
	const toggle = async (page: Page) => {
		await page.goto(`${origin}/settings/advanced`);
		await Promise.all([
			page.waitForEvent("load"),
			page
				.getByRole("checkbox", { name: /Make email available offline/ })
				.click(),
		]);
	};
	const clickSignOut = async (page: Page) => {
		await page.getByRole("button", { name: "Account", exact: true }).click();
		await page.getByRole("menuitem", { name: "Sign out" }).click();
	};
	const signedOut = (page: Page) => page.waitForURL(origin + "/sign-in");
	const signBackIn = async (page: Page) => {
		server.signIn(true);
		await page.goto(message);
	};
	/** Leaves the page as its session check reads the downloads, and has the browser keep it for the Back button. */
	const leaveMidCheck = async (page: Page, url: string) => {
		await page.evaluate(async () => {
			await window.pwaTest.checkSession();
			const { json } = Response.prototype;
			await new Promise<void>((answered) => {
				Response.prototype.json = async function () {
					const body = await json.call(this);
					if (!this.url.endsWith("/api/session")) return body;
					answered();
					await new Promise<void>((left) =>
						window.addEventListener("pagehide", ({ persisted }) => {
							sessionStorage.setItem("kept-page", String(persisted));
							left();
						}),
					);
					return body;
				};
				void window.pwaTest.checkSession();
			});
		});
		await page.goto(url);
		assert.equal(
			await page.evaluate(() => sessionStorage.getItem("kept-page")),
			"true",
		);
	};
	server.serveNext(false);
	server.signIn(true);
	try {
		// 1. Two tabs ask at once; the first answer is the browser's.
		const race = await launch();
		const first = await open(race, message);
		const second = await open(race, message);
		await first.getByText(question).waitFor();
		await second.getByText(question).waitFor();
		await answer(first, "Yes");
		await verified(first);
		await download(first, origin);
		let firstLoads = 0;
		first.on("load", () => {
			firstLoads++;
		});
		await answer(second, "No");
		assert.equal(await choice(second), "yes");
		await verified(second);
		await verified(first);
		await first
			.frameLocator('iframe[title="Email content"]')
			.getByText("Old downloaded body", { exact: true })
			.waitFor();
		assert.equal(firstLoads, 0, "a losing No leaves the Yes tab alone");
		await race.close();

		// 2. No: reading a message stores nothing.
		const context = await launch();
		const page = await open(context, message);
		await answer(page, "No");
		await page
			.getByRole("heading", { name: "Old category mail", exact: true })
			.waitFor();
		await page.locator('iframe[title="Email content"]').waitFor();
		await page.waitForLoadState("networkidle");
		assert.equal(await page.evaluate(() => !!window.pwaTest.offline()), false);
		assert.deepEqual(await stored(page), nothingStored);

		// 3. A browser from the previous release has downloads and no answer.
		await toggle(page);
		await verified(page);
		await download(page, origin);
		await page.evaluate(() => localStorage.removeItem("remit:offline"));
		await page.reload();
		await page.getByText(question).waitFor();
		await answer(page, "No");
		await wiped(page);
		assert.equal(await choice(page), "no");

		// 4. A No tab signs out after another tab opted in. The page it left before
		// that must not hold up the other tab.
		await leaveMidCheck(page, message);
		await page.getByRole("button", { name: "Account", exact: true }).waitFor();
		const optIn = await context.newPage();
		await toggle(optIn);
		await verified(optIn);
		await download(optIn, origin);
		const signOuts = server.signOuts();
		await context.setOffline(true);
		await clickSignOut(page);
		await page
			.getByText("Couldn't sign you out. You are still signed in.")
			.waitFor();
		assert.equal(await choice(page), "yes");
		await context.setOffline(false);
		await clickSignOut(page);
		await Promise.all([signedOut(page), signedOut(optIn)]);
		assert.equal(server.signOuts(), signOuts + 1);
		await wiped(page);
		assert.equal(await page.evaluate(() => !!window.pwaTest.offline()), false);
		await page.close();

		// 5. The setting off and on, with both stores populated.
		await signBackIn(optIn);
		await answer(optIn, "Yes");
		await verified(optIn);
		await download(optIn, origin);
		await toggle(optIn);
		await wiped(optIn);
		assert.equal(await choice(optIn), "no");
		await toggle(optIn);
		await verified(optIn);
		await download(optIn, origin);

		await context.close();
		console.log(
			"Offline choice OK: first answer wins, No stores nothing, a previous release is asked, a No tab signs out both tabs, and disabling downloads wipes saved mail.",
		);
	} finally {
		server.signIn(false);
		server.serveNext(false);
	}
}
