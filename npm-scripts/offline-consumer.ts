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
	/Session verified|session unverified|Opening downloads|Restoring downloads|MiB used|may be removed|Keep downloads on this device|Remove downloads|Verify your session to download mail|First-time offline sign-in|Persistent storage granted|Verify session \/ sign in|Could not save downloads/;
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
	setLapsed(on: boolean): void;
	lapsedSessionChecks(): number;
	draftSubject(): string;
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
		)}:/api/mailboxes/inbox/threads?order=desc`;
		const inboxRecords = async () =>
			(await readStore(page)).keys.filter((key) =>
				key.endsWith(":/api/mailboxes/inbox/threads?order=desc"),
			);
		await page.waitForFunction(() => !!navigator.serviceWorker.controller);
		setMessages("foreground-mail");
		const opened = observeApi(page);
		await page.goto(`${origin}/mail/inbox`);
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
		await page.waitForFunction(() => window.pwaTest.offline()?.state.verified);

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
		setMessages("missing-mail", "next-mail");
		await run();
		assert.deepEqual(
			await page.evaluate(async () =>
				Promise.all(
					["missing-mail", "next-mail"].map(
						async (messageId) =>
							!!(await caches.match(`/content/${messageId}/html`)),
					),
				),
			),
			[false, true],
			"a 404 leaves the next body downloadable",
		);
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
		await page.goto(`${origin}/mail/inbox`);
		await inboxRow.waitFor();
		assert.deepEqual(await queryRecords(), []);
		await page.goto(`${origin}/mail/inbox/thread-1/refresh-mail`);
		await body.waitFor();
		assert.deepEqual(await queryRecords(), []);
		await context.setOffline(true);
		await page.reload();
		await body.waitFor();
		assert.deepEqual(await queryRecords(), []);
		await page.goto(`${origin}/mail/inbox`);
		await inboxRow.waitFor();
		await context.setOffline(false);
		await page.goto(`${origin}/downloads`);
		await waitForTag(page, true);

		const peer = await context.newPage();
		await peer.goto(`${origin}/settings/advanced`);
		await peer.waitForFunction(() => window.pwaTest.offline()?.state.verified);
		const verify = () =>
			peer.evaluate(() => window.pwaTest.offline()!.verify());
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
		assert.equal(await verify(), true);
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
const recordOfflineReports = (page: Page) =>
	page.evaluate(() => {
		const reports: string[] = [];
		window.pwaTest.offlineReports = reports;
		window.addEventListener("remit:offline-error", (event) => {
			reports.push((event as CustomEvent<Error>).detail.message);
		});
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
			// Storage an older build wrote, without the binding mirror.
			localStorage.removeItem("remit-offline-binding");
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
				epoch?: string;
				refreshOff?: boolean;
				reading?: { body: string; type: string };
			}>((resolve, reject) => {
				const tx = db.transaction("data", "readonly");
				const data = tx.objectStore("data");
				const keys = data.getAllKeys();
				const partition = data.get("partition");
				const epoch = data.get("epoch");
				const refreshOff = data.get("refresh-off");
				const reading = readingKey ? data.get(readingKey) : undefined;
				tx.oncomplete = () =>
					resolve({
						keys: keys.result.map(String),
						partition: partition.result,
						epoch: epoch.result,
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
const priorRecords = (
	prior: Partition,
	epoch = prior.epoch,
): [string, unknown][] => [
	["partition", prior],
	["epoch", epoch],
	[`api:${prior.generation}:/api/mailboxes`, { body: "[]" }],
	[`part:${prior.generation}:/content/prior`, { mime: "text/plain" }],
	[`external-image:${prior.generation}:x`, "image bytes"],
	["refresh-off", true],
];
const assertUpgraded = async (page: Page, prior: Partition) => {
	const { keys, partition, epoch, refreshOff, caches, memory } =
		await readStore(page);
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
	assert.equal(epoch, partition?.epoch);
	assert.notEqual(epoch, prior.epoch);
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
		return context;
	};
	let context = await launch();
	try {
		let page = await context.newPage();
		const sessionStatus = () =>
			page.evaluate(() => window.pwaTest.offline()?.snapshot().session?.status);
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
			epoch: "prior-epoch",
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
		const boot = await bootRequest;
		assert.equal(
			await recovery.evaluate(() => window.pwaTest.offline()?.state.partition),
			undefined,
		);
		await context.setOffline(true);
		await recovery.waitForFunction(
			() => window.pwaTest.offline()?.snapshot().session?.status === "offline",
		);
		await recovery.evaluate(() => {
			window.addEventListener(
				"online",
				() => {
					document.documentElement.dataset.reconnected = "yes";
				},
				{ once: true },
			);
		});
		await context.setOffline(false);
		await recovery.waitForFunction(
			() => document.documentElement.dataset.reconnected === "yes",
		);
		assert.equal(sessionRequests, 1, "reconnect waits for the boot check");
		const freshResponse = recovery.waitForResponse(
			(response) =>
				response.url() === sessionUrl && response.request() !== boot,
		);
		releaseBoot.resolve();
		assert.equal((await freshResponse).status(), 200);
		await recovery.waitForFunction(
			() => !!window.pwaTest?.offline()?.state.verified,
		);
		await assertUpgraded(recovery, prior);
		await recovery
			.getByRole("button", { name: "Remove downloads", exact: true })
			.waitFor();
		assert.equal(
			await recovery.evaluate(() => localStorage.getItem("remit:offline")),
			"yes",
			"the choice survives the wipe and the reload",
		);
		assert.equal(
			await recovery.getByText("make your email available offline").count(),
			0,
		);
		assert.equal(sessionRequests, 2, "reconnect makes one fresh session check");
		assert.equal(
			await recovery.evaluate(
				() => window.pwaTest.offline()?.snapshot().session?.status,
			),
			"ready",
		);
		await context.setOffline(true);
		await recovery.waitForFunction(
			() => window.pwaTest.offline()?.snapshot().session?.status === "offline",
		);
		assert.equal(
			await recovery.evaluate(
				() => window.pwaTest.offline()?.snapshot().verified,
			),
			false,
		);
		await recovery.close();
		await context.setOffline(false);
		// A lower format number leaves this format's tabs verified; a higher one revokes them.
		const listener = await context.newPage();
		await listener.goto(`${origin}/settings/advanced`);
		await listener.waitForFunction(
			() => !!window.pwaTest?.offline()?.state.verified,
		);
		const poster = await context.newPage();
		await poster.goto(`${origin}/settings/advanced`);
		const post = (format: number) =>
			poster.evaluate((format) => {
				const channel = new BroadcastChannel("remit-offline");
				channel.postMessage(format);
				channel.close();
			}, format);
		// Same-origin delivery follows creation order: the runtime's channel hears it first.
		const probe = await listener.evaluateHandle(() => {
			const channel = new BroadcastChannel("remit-offline");
			return {
				delivered: new Promise<void>((resolve) => {
					channel.onmessage = () => {
						channel.close();
						resolve();
					};
				}),
			};
		});
		await post(OFFLINE_FORMAT);
		await probe.evaluate(({ delivered }) => delivered);
		assert.equal(
			await listener.evaluate(() => window.pwaTest.offline()?.state.verified),
			true,
		);
		await post(OFFLINE_FORMAT + 1);
		await listener.waitForFunction(
			() => !window.pwaTest.offline()?.state.partition,
		);
		await poster.close();
		await listener.close();
		// A wipe stopped after its epoch write finishes on the next boot.
		const crashed = await context.newPage();
		await crashed.goto(`${origin}/settings/advanced`);
		const interrupted: Partition = {
			...prior,
			generation: "interrupted-generation",
		};
		await seedStore(
			crashed,
			priorRecords(interrupted, "rotated-epoch"),
			contentCache(interrupted),
		);
		await crashed.reload();
		await crashed.waitForFunction(
			() => !!window.pwaTest?.offline()?.state.verified,
		);
		await assertUpgraded(crashed, interrupted);
		await crashed.close();
		// A newer format is left untouched behind the existing startup error.
		const newer = await context.newPage();
		await newer.goto(`${origin}/settings/advanced`);
		await newer.waitForFunction(
			() => !!window.pwaTest?.offline()?.state.verified,
		);
		const future: Partition = {
			key: "tenant-a",
			generation: "newer-generation",
			format: OFFLINE_FORMAT + 1,
			epoch: "newer-epoch",
		};
		await seedStore(
			newer,
			[
				["partition", future],
				["epoch", future.epoch],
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
			[opened.keys, opened.partition, opened.epoch, opened.caches],
			[seeded.keys, seeded.partition, seeded.epoch, seeded.caches],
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
			() => !!window.pwaTest?.offline()?.state.verified,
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
				!!window.pwaTest.offline()?.state.verified,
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
		// The page binds its describe GET to what it verified, and the real
		// worker claims it and marks it checked.
		const describe = await describeAnswer;
		const { key, generation, epoch } = current;
		assert.deepEqual(
			JSON.parse((await describe.request().allHeaders())["x-remit-binding"]),
			{ key, generation, epoch },
		);
		assert.equal((await describe.allHeaders())["x-remit-binding"], "checked");
		await savedReading(
			page,
			`api:${current.generation}:/api/messages/old-mail`,
			"Old retained mail",
		);
		await imagesReady(page);
		await attachment(page);
		assert.doesNotMatch(await page.locator("body").innerText(), shellStatus);
		assert.equal(
			await page.evaluate(() => window.pwaTest.offline()?.state.verified),
			true,
			"signed URL repair must not invalidate the session",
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
		assert.equal(
			await page.evaluate(() => window.pwaTest.offline()?.state.verified),
			false,
		);
		assert.equal(await sessionStatus(), "offline");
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
		await page.getByTestId("message-body-error-banner").waitFor();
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
		// Reconnect verifies identity; server/transport rejection never starts login.
		controls.setSession("tenant-a", 503);
		await context.setOffline(false);
		await page
			.getByRole("alert")
			.filter({ hasText: "Session verification failed: 503" })
			.waitFor();
		assert.equal(await sessionStatus(), "failed");
		assert.equal(
			await page.evaluate(() => window.pwaTest.reauthentications),
			0,
		);
		controls.setSession("tenant-a", 401);
		await page.evaluate(() => window.pwaTest.offline()!.verify());
		assert.equal(await sessionStatus(), "signedOut");
		await page.getByRole("alertdialog").waitFor();
		await page
			.getByRole("button", { name: "Continue reading downloaded mail" })
			.click();
		await imagesReady(page);
		await page.evaluate(() => window.pwaTest.offline()!.verify());
		await page.getByRole("button", { name: "Sign in", exact: true }).click();
		assert.equal(
			await page.evaluate(() => window.pwaTest.reauthentications),
			1,
		);
		await page.evaluate(() => {
			window.pwaTest.reauthentications = 0;
		});
		controls.setSession("tenant-a");
		await page.evaluate(() => window.pwaTest.offline()!.verify());
		assert.equal(await sessionStatus(), "ready");
		controls.setSession("tenant-a", 302);
		await page.evaluate(() => window.pwaTest.offline()?.verify());
		assert.equal(await sessionStatus(), "signedOut");
		controls.setSession("tenant-a");
		await page.evaluate(() => window.pwaTest.offline()?.verify());
		await page.waitForFunction(
			() => !!window.pwaTest.offline()?.state.verified,
		);
		// Render first: with the session check held and every page IndexedDB
		// request stalled, the first inbox row paints. Released, the check runs
		// and its refusal brings the notice over the rendered inbox.
		const renderFirst = await context.newPage();
		// A string, so the compiler adds no helpers the page lacks.
		await renderFirst.addInitScript({
			content: `
				const storage = Promise.withResolvers();
				window.releaseStorage = storage.resolve;
				window.storageOpens = 0;
				const open = IDBFactory.prototype.open;
				IDBFactory.prototype.open = function (name, version) {
					window.storageOpens++;
					const request = open.call(this, name, version);
					for (const type of ["success", "error"]) {
						let handler = null;
						Object.defineProperty(request, "on" + type, {
							get() { return handler; },
							set(next) { handler = next; },
						});
						request.addEventListener(type, (event) => {
							storage.promise.then(() => handler?.call(request, event));
						});
					}
					return request;
				};
			`,
		});
		const heldSession = Promise.withResolvers<Route>();
		await renderFirst.route(`${origin}/api/session`, (route) =>
			heldSession.resolve(route),
		);
		const firstRow = renderFirst.getByText("Quarterly report").first();
		await renderFirst.goto(`${origin}/mail/inbox`);
		await firstRow.waitFor();
		assert.ok(
			await renderFirst.evaluate(
				() => (window as Window & { storageOpens?: number }).storageOpens,
			),
			"startup opened IndexedDB alongside the inbox fetch",
		);
		await renderFirst.evaluate(() =>
			(window as Window & { releaseStorage?: () => void }).releaseStorage?.(),
		);
		await (await heldSession.promise).fulfill({ status: 401 });
		await renderFirst.getByRole("alertdialog").waitFor();
		assert.ok(await firstRow.isVisible(), "the notice opens over the inbox");
		await renderFirst
			.getByRole("button", { name: "Continue reading downloaded mail" })
			.click();
		await renderFirst.unroute(`${origin}/api/session`);
		await renderFirst.goto(`${origin}/mail/inbox/thread-1/late-mail`);
		await renderFirst.evaluate(() =>
			(window as Window & { releaseStorage?: () => void }).releaseStorage?.(),
		);
		await renderFirst
			.frameLocator('iframe[title="Email content"]')
			.getByText("Old downloaded body")
			.waitFor();
		await renderFirst.close();
		// Access lapses while composing: one session check and one renewal, no
		// notice, and the typed text is back in the composer and on the server.
		await page.evaluate(() => localStorage.setItem("pwa-renew", "yes"));
		await page.goto(`${origin}/mail/outbox/compose/draft-one`);
		const subject = page.locator("[data-subject-field]");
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
			page.waitForFunction(() => !!window.pwaTest.offline()?.state.verified),
		]);
		assert.equal(controls.lapsedSessionChecks(), 1);
		assert.deepEqual(controls.renewals, ["/auth/renew"]);
		assert.equal(await page.getByRole("alertdialog").count(), 0);
		assert.match(await bodyText(), /Typed while the session lapsed\./);
		assert.match(controls.draftText(), /Typed while the session lapsed\./);
		// The same lapse in a browser that answered No: no runtime, one session
		// read, one renewal, no notice, and the text is back and saved. Without
		// downloads the app sits behind the online gate, which needs a session.
		controls.signIn(true);
		await page.evaluate(() => {
			localStorage.setItem("remit:offline", "no");
			sessionStorage.removeItem("pwa-renewed");
		});
		const checksBefore = controls.lapsedSessionChecks();
		await page.goto(`${origin}/mail/outbox/compose/draft-one`);
		await page.waitForFunction(
			() =>
				!!document.querySelector<HTMLInputElement>("[data-subject-field]")
					?.value,
		);
		assert.equal(await page.evaluate(() => !!window.pwaTest.offline()), false);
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
		assert.equal(controls.lapsedSessionChecks(), checksBefore + 1);
		assert.deepEqual(controls.renewals, ["/auth/renew", "/auth/renew"]);
		assert.equal(await page.getByRole("alertdialog").count(), 0);
		assert.match(await bodyText(), /Typed in a No browser\./);
		assert.match(controls.draftText(), /Typed in a No browser\./);
		await page.evaluate(() => localStorage.setItem("remit:offline", "yes"));
		controls.signIn(false);
		// Renewal refused: the host guard already renewed this tab. A save the
		// lapsed edge refuses brings the notice and nothing renews; a write after
		// "Continue reading" fails visibly and reaches no server.
		await page.evaluate(() => {
			localStorage.setItem("pwa-renew", "yes");
			sessionStorage.setItem("pwa-renewed", "yes");
		});
		await page.goto(`${origin}/mail/outbox/compose/draft-one`);
		// Edit the draft once it has loaded, or the load writes over the edit.
		await page.waitForFunction(
			() =>
				!!document.querySelector<HTMLInputElement>("[data-subject-field]")
					?.value,
		);
		const storedSubject = controls.draftSubject();
		controls.setLapsed(true);
		await subject.fill("Refused while the session lapsed");
		await page.getByRole("alertdialog").waitFor();
		await page
			.getByRole("button", { name: "Continue reading downloaded mail" })
			.click();
		await subject.fill("Written after continuing to read");
		await page
			.getByText(/Session unverified/)
			.first()
			.waitFor();
		await page.getByRole("alertdialog").waitFor();
		assert.equal(controls.draftSubject(), storedSubject);
		assert.deepEqual(controls.renewals, ["/auth/renew", "/auth/renew"]);
		controls.setLapsed(false);
		await page.getByRole("button", { name: "Sign in", exact: true }).click();
		await page.getByRole("alertdialog").waitFor({ state: "detached" });
		await page.evaluate(() => localStorage.removeItem("pwa-renew"));
		// A fresh document under a lapsed session renews once, and the opened
		// mail renders with its body from storage.
		const lapsedChecks = controls.lapsedSessionChecks();
		const renewalCount = controls.renewals.length;
		const bodyFetches = () =>
			controls.contentRequests.filter((path) =>
				path.startsWith("/content/old-mail/html"),
			).length;
		const bodiesBefore = bodyFetches();
		const lapsedTab = await context.newPage();
		await lapsedTab.addInitScript(() =>
			localStorage.setItem("pwa-renew", "yes"),
		);
		controls.setLapsed(true);
		const lapsedRenewal = lapsedTab.waitForRequest(/\/auth\/renew/);
		await lapsedTab.goto(`${origin}/downloads/old-mail`);
		await lapsedRenewal;
		await lapsedTab
			.getByRole("heading", { name: "Old retained mail" })
			.waitFor();
		await imagesReady(lapsedTab);
		assert.equal(controls.lapsedSessionChecks(), lapsedChecks + 1);
		assert.equal(controls.renewals.length, renewalCount + 1);
		assert.equal(bodyFetches(), bodiesBefore, "the body opens from storage");
		await lapsedTab.evaluate(() => localStorage.removeItem("pwa-renew"));
		await lapsedTab.close();
		await page.goto(`${origin}/downloads/old-mail`);
		await page.waitForFunction(
			() => !!window.pwaTest.offline()?.state.verified,
		);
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
						new AbortController().signal,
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
			await window.pwaTest.offline()?.refreshReading();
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
						new AbortController().signal,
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
				new AbortController().signal,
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
		// Inject a failure at the actual Cache API write, leaving all browser stores real.
		const cacheFailure = await page.evaluate(async () => {
			const original = Cache.prototype.put;
			Cache.prototype.put = async () => {
				throw new DOMException("Cache quota exceeded", "QuotaExceededError");
			};
			try {
				await window.pwaTest
					.offline()!
					.content("/content/probe/quota", "text/plain", () =>
						fetch("/content/probe/quota"),
					);
				return "unexpected success";
			} catch (error) {
				return (error as Error).message;
			} finally {
				Cache.prototype.put = original;
			}
		});
		assert.match(cacheFailure, /quota/i);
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
		await page
			.getByRole("button", { name: "Remove downloads", exact: true })
			.click();
		await page.waitForFunction(
			() => !!window.pwaTest?.offline()?.state.verified,
		);
		await page.goto(`${origin}/downloads/old-mail`);
		await imagesReady(page);
		// A second tab removes downloads before its initial identity read completes.
		// Delay only the first real IDB read; all stores and messaging stay native.
		const starting = await context.newPage();
		await starting.addInitScript(() => {
			const get = IDBObjectStore.prototype.get;
			let first = true;
			IDBObjectStore.prototype.get = function (key) {
				const request = get.call(this, key);
				if (first && key === "partition") {
					first = false;
					document.documentElement.dataset.offlineStart = "waiting";
					request.addEventListener(
						"success",
						(event) => {
							event.stopImmediatePropagation();
							window.addEventListener(
								"release-offline-start",
								() => {
									request.dispatchEvent(new Event("success"));
								},
								{ once: true },
							);
						},
						{ once: true },
					);
				}
				return request;
			};
		});
		await starting.goto(`${origin}/downloads`);
		await starting.waitForFunction(
			() => document.documentElement.dataset.offlineStart === "waiting",
		);
		await starting.evaluate(() => window.pwaTest.offline()!.removeDownloads());
		await page.waitForFunction(
			() => !window.pwaTest.offline()?.state.partition,
			undefined,
			{ timeout: 5000 },
		);
		await page
			.getByRole("heading", { name: "Old retained mail" })
			.waitFor({ state: "detached" });
		await starting.evaluate(() =>
			window.dispatchEvent(new Event("release-offline-start")),
		);
		assert.equal(
			await starting.evaluate(() => window.pwaTest.offline()?.state.partition),
			undefined,
		);
		await starting.close();
		await page.reload();
		await imagesReady(page);
		// Hold a real network read across a cross-tab wipe.
		await page.evaluate(async () => {
			const runtime = window.pwaTest.offline()!;
			window.pwaTest.slowSave = runtime
				.content("/content/probe/slow", "text/plain", () =>
					fetch("/content/probe/slow"),
				)
				.then(
					() => "saved",
					(error: Error) => error.message,
				);
		});
		await page.evaluate(() => {
			window.pwaTest.slowImageSave = window.pwaTest
				.offline()!
				.externalImage(
					"/api/image-proxy",
					"https://tracking.invalid/pixel?token=slow",
					new AbortController().signal,
				)
				.then(
					() => "saved",
					(error: Error) => error.message,
				);
		});
		await controls.slowImageRequested;
		await controls.slowRequested;
		const peer = await context.newPage();
		await peer.goto(`${origin}/downloads/old-mail`);
		await peer.getByRole("heading", { name: "Old retained mail" }).waitFor();
		await page.evaluate(() => window.pwaTest.offline()!.removeDownloads());
		await peer.waitForFunction(
			() => !window.pwaTest.offline()?.state.partition,
		);
		controls.releaseSlow();
		controls.releaseSlowImage();
		assert.match(
			await page.evaluate(() => window.pwaTest.slowImageSave!),
			/removed/,
		);
		assert.match(
			await page.evaluate(() => window.pwaTest.slowSave!),
			/removed/,
		);
		assert.deepEqual(
			await page.evaluate(async () =>
				(await indexedDB.databases()).map(({ name }) => name),
			),
			[],
			"removeDownloads deletes the database and late writes cannot recreate it",
		);
		assert.deepEqual(
			await page.evaluate(async () =>
				(await caches.keys()).filter((name) =>
					name.startsWith("remit-content-"),
				),
			),
			[],
		);
		assert.ok(
			await page.evaluate(async () =>
				(await caches.keys()).some((name) => name.startsWith("remit-shell-")),
			),
		);
		await peer.close();
		// A new document can bind again; a different tenant must purge before rendering.
		await page.reload();
		await page.waitForFunction(
			() => !!window.pwaTest.offline()?.state.verified,
		);
		// A tab that missed the wipe's broadcast learns of it from the worker:
		// the stale answer revokes its partition and empties its query cache.
		const suspended = await context.newPage();
		await suspended.goto(`${origin}/downloads/old-mail`);
		await suspended
			.getByRole("heading", { name: "Old retained mail" })
			.waitFor();
		await page.evaluate(() =>
			navigator.locks.request(
				"remit-offline-storage",
				() =>
					new Promise((resolve, reject) => {
						const request = indexedDB.deleteDatabase("remit-offline");
						request.onsuccess = resolve;
						request.onerror = () => reject(request.error);
					}),
			),
		);
		const staleAnswer = suspended.waitForResponse(
			(response) =>
				response.url().endsWith("/api/messages/old-mail") &&
				response.status() === 409 &&
				response.headers()["x-remit-binding"] === "stale",
		);
		await suspended.evaluate(() => window.pwaTest.offline()!.refreshReading());
		await staleAnswer;
		await suspended.waitForFunction(
			() => !window.pwaTest.offline()?.state.partition,
		);
		assert.deepEqual(
			await suspended.evaluate(() => ({
				verified: window.pwaTest.offline()?.state.verified,
				queries: window.pwaTest.queryClient?.getQueryCache().getAll().length,
			})),
			{ verified: false, queries: 0 },
		);
		await suspended.close();
		await page.reload();
		await page.waitForFunction(
			() => !!window.pwaTest.offline()?.state.verified,
		);
		await page.goto(`${origin}/downloads/old-mail`);
		await imagesReady(page);
		controls.setSession("tenant-b");
		await page.evaluate(() => window.pwaTest.offline()!.verify());
		await page.waitForFunction(
			() =>
				!window.pwaTest.offline()?.state.partition &&
				window.pwaTest.reauthentications === 1,
		);
		assert.deepEqual(
			await page.evaluate(async () =>
				(await caches.keys()).filter((name) =>
					name.startsWith("remit-content-"),
				),
			),
			[],
		);
		await page.reload();
		await page.waitForFunction(
			() => window.pwaTest.offline()?.state.partition?.key === "tenant-b",
		);
		// The failed Cache write and image reads since then said nothing.
		assert.equal(contentFailures().length, 2);

		// Delivery advances the round stamp without reporting mailbox UID growth.
		await page.goto(
			`${origin}/mail/brief/old-category-thread/old-category-mail`,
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

		await context.close();
		context = await launch(true);
		page = await context.newPage();
		await page.goto(`${origin}/downloads/reply-mail`);
		await replyBody(page.getByRole("article")).waitFor();
		console.log(
			"Offline consumer OK: process restarts, a reply delivered to an open thread, both auth contexts, CID and attachment bytes, quota failures, tenant changes and cross-tab wipe races.",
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
	/** Holds the next sign-out response; resolves once it arrives. */
	holdSignOut(): { arrived: Promise<void>; release(): void };
	serveNext(next: boolean): void;
}

export async function testOfflineChoice(
	browser: Browser,
	origin: string,
	server: ChoiceServer,
): Promise<void> {
	const question = "Do you want Remit to make your email available offline?";
	const message = `${origin}/mail/brief/old-category-thread/old-category-mail`;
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
		page.waitForFunction(() => !!window.pwaTest?.offline()?.state.verified);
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
	const signedOut = (page: Page) =>
		page
			.locator('[data-account-probe="signed-out"]')
			.waitFor({ state: "attached" });
	const signBackIn = async (page: Page) => {
		server.signIn(true);
		await page.reload();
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

		// 4. A No tab signs out after another tab opted in.
		await page.goto(message);
		await page.getByRole("button", { name: "Account", exact: true }).waitFor();
		const optIn = await context.newPage();
		await toggle(optIn);
		await verified(optIn);
		await download(optIn, origin);
		let signOuts = server.signOuts();
		await clickSignOut(page);
		await signedOut(page);
		assert.equal(server.signOuts(), ++signOuts);
		await wiped(page);
		assert.equal(await page.evaluate(() => !!window.pwaTest.offline()), false);
		await page.close();

		// 5. The setting off and on, with both stores populated.
		await signBackIn(optIn);
		await verified(optIn);
		await download(optIn, origin);
		await toggle(optIn);
		await wiped(optIn);
		assert.equal(await choice(optIn), "no");
		await toggle(optIn);
		await verified(optIn);
		await download(optIn, origin);

		// 6. A failed wipe still signs out, and the failure surfaces.
		await optIn.goto(message);
		const failure = optIn.waitForEvent("pageerror", (error) =>
			/Download removal failed/.test(error.message),
		);
		await optIn.evaluate(() => {
			const deleteDatabase = IDBFactory.prototype.deleteDatabase;
			IDBFactory.prototype.deleteDatabase = () => {
				IDBFactory.prototype.deleteDatabase = deleteDatabase;
				throw new DOMException("Download removal failed", "UnknownError");
			};
		});
		await clickSignOut(optIn);
		await failure;
		await signedOut(optIn);
		assert.equal(server.signOuts(), ++signOuts);
		const afterFailure = await stored(optIn);
		assert.deepEqual(afterFailure.caches, []);
		assert.deepEqual(afterFailure.databases, ["remit-offline"]);

		// 7. Sign-out during a real update: the update waits for the logout.
		await signBackIn(optIn);
		await verified(optIn);
		await download(optIn, origin);
		await optIn.goto(message);
		const updateReleased = optIn.evaluate(
			() =>
				new Promise<void>((resolve) =>
					navigator.serviceWorker.addEventListener("message", (event) => {
						if (event.data === "remit:release-update") resolve();
					}),
				),
		);
		const held = server.holdSignOut();
		await clickSignOut(optIn);
		await held.arrived;
		server.serveNext(true);
		await optIn.evaluate(async () => {
			await (await navigator.serviceWorker.getRegistration())?.update();
		});
		await optIn.waitForFunction(
			async () => !!(await navigator.serviceWorker.getRegistration())?.waiting,
		);
		await optIn.evaluate(async () =>
			(await navigator.serviceWorker.getRegistration())?.waiting?.postMessage(
				"remit:check-update",
			),
		);
		await updateReleased;
		assert.equal(server.signOuts(), signOuts, "the logout is still held");
		held.release();
		await signedOut(optIn);
		await wiped(optIn);
		server.signIn(true);
		await optIn.waitForFunction(
			() => window.pwaTest?.version === "consumer-pwa-v2",
		);
		assert.equal(await choice(optIn), "yes");
		await verified(optIn);
		assert.equal(await optIn.getByText(question).count(), 0);
		await context.close();
		console.log(
			"Offline choice OK: first answer wins, No stores nothing, a previous release is asked, a No tab and a failed wipe still sign out, the setting wipes, sign-out survives an update.",
		);
	} finally {
		server.signIn(false);
		server.serveNext(false);
	}
}
