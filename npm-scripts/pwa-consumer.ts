import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, dirname, extname, join } from "node:path";
import { promisify } from "node:util";
import { gunzipSync } from "node:zlib";
import type { QueryClient } from "@tanstack/react-query";
import { type Browser, chromium, firefox, type Page } from "playwright";
import type { OfflineRuntime } from "../packages/web-client/src/lib/offline-runtime.ts";
import {
	makeAccount,
	makeConfig,
	makeLabel,
	makeMailbox,
	makeSidebar,
	makeThreadMessage,
	makeUserSettings,
} from "../packages/web-client/src/test-support/fixtures.ts";
import {
	testBackgroundRefresh,
	testOfflineChoice,
	testOfflineReading,
} from "./offline-consumer.ts";

declare global {
	interface Window {
		pwaTest: {
			checkSession(): Promise<unknown>;
			dirty: boolean;
			offline: () => OfflineRuntime | undefined;
			queryClient?: QueryClient;
			offlineReports?: string[];
			slowSave?: Promise<string>;
			heldSave?: { started: boolean; fail(): void };
			openedBody?: string;
			slowImageSave?: Promise<string>;
			/** The build that `config.js` names. */
			version: string;
			/** The scripts this document runs: one build changes them, one does not. */
			scripts: string;
			restored?: boolean;
			loadProbe: () => Promise<unknown>;
		};
		/** Mail part records whose IndexedDB transaction has completed. */
		savedPartKeys?: string[];
		recoveryDecisions?: number;
		allowPwaRegistration?: () => void;
		pwaRegistration?: ServiceWorkerRegistration;
		/** The worker build this document last compared itself with and stayed. */
		settledWorker?: string;
	}
}

const dist = process.argv[2];
const swFile = join(dist, "sw.js");
const worker = readFileSync(swFile, "utf8");
assert.ok(
	!/importScripts\s*\(/.test(worker),
	"worker must bundle its dependencies",
);
assert.equal(
	JSON.parse(readFileSync(join(dist, "manifest.webmanifest"), "utf8")).name,
	"Consumer Mail",
);
const assets = readdirSync(join(dist, "assets"))
	.map((file) => `assets/${file}`)
	.filter((file) => !file.startsWith("assets/aws-rum-"));
for (const file of [...assets, "config.js", "manifest.webmanifest"]) {
	assert.ok(worker.includes(file), `precache missing ${file}`);
}
assert.ok(!worker.includes('url:"index.html"'), "precache uses canonical /");
assert.ok(!worker.includes("spellcheck/"), "spellcheck stays out of precache");
const types: Record<string, string> = {
	".html": "text/html",
	".js": "application/javascript",
	".css": "text/css",
	".json": "application/json",
	".webmanifest": "application/manifest+json",
	".wasm": "application/wasm",
	".mjs": "application/javascript",
	".png": "image/png",
};
let serving = dist;
let failInstall = false;
/** Served as `/sw.js` in place of the deployed build's own worker. */
let heldWorker: string | undefined;
let heldConfig: string | undefined;
let inboxProbe = true;
const oldCategoryRow = makeThreadMessage({
	messageId: "old-category-mail",
	threadId: "old-category-thread",
	mailboxId: "mbx-inbox",
	category: "marketing",
	subject: "Old category mail",
	sentDate: 0,
	isRead: true,
});
let namesBuild = false;
// A request that reaches the old worker as it stops restarts it. Chrome then
// waits five minutes before it lets the new worker take over.
const takeover = { timeout: 330_000 };
/** A release that changes scripts, and one that changes none. */
const next = join(dirname(dist), "dist-next");
const unchanged = join(dirname(dist), "dist-unchanged");
const builds = new Map([
	[dist, "consumer-pwa-v1"],
	[unchanged, "consumer-pwa-v1-again"],
	[next, "consumer-pwa-v2"],
]);
const buildOf = () => builds.get(serving);
const build = (outDir: string, scripts: string) =>
	promisify(execFile)(
		process.execPath,
		[
			join(dirname(dist), "node_modules/vite/bin/vite.js"),
			"build",
			"--outDir",
			basename(outDir),
		],
		{
			cwd: dirname(dist),
			env: {
				...process.env,
				REMIT_TEST_COMMIT: builds.get(outDir),
				VITE_SCRIPTS: scripts,
			},
			maxBuffer: 4 * 1024 * 1024,
		},
	);
/** Scripts sent with their bytes, not answered with a 304. */
const sentScripts: string[] = [];
/** Waits until the tab, asked by its own check, decides whether to reload. */
const recoveryDecided = async (page: Page) => {
	await page.evaluate(() => {
		window.recoveryDecisions = 0;
		// The tab reads this blocker only when a reload is due.
		Object.defineProperty(window.pwaTest, "dirty", {
			configurable: true,
			get() {
				window.recoveryDecisions = (window.recoveryDecisions ?? 0) + 1;
				return false;
			},
		});
	});
	await page.waitForFunction(() => !!window.recoveryDecisions, null, {
		timeout: 15_000,
	});
};
const replyRow = makeThreadMessage({
	...oldCategoryRow,
	messageId: "reply-mail",
	threadMessageId: "reply-turn",
	subject: "Reply delivered while reading",
	fromName: "Reply sender",
	sentDate: 1,
});
let syncStamp = Date.now();
let replyPending = false;
let replyDelivered = false;
let savedSubject: string | undefined;
let pendingSubject: string | undefined;
const missingStatic = new Set<string>();
let finishSave!: () => void;
const saveGate = new Promise<void>((resolve) => {
	finishSave = resolve;
});
const draft = {
	outboxMessageId: "draft-one",
	accountId: "acc-1",
	fromAddress: "alice@example.com",
	toAddresses: ["recipient@example.com"],
	ccAddresses: [],
	bccAddresses: [],
	attachments: [],
	references: [],
	subject: "Saved subject",
	textBody: "Saved body",
	status: "draft",
	createdAt: 0,
	updatedAt: 0,
};
let tenant = "tenant-a";
let sessionStatus = 200;
let signedIn = false;
let signOuts = 0;
let refreshMessages = ["old-mail"];
const contentRequests: string[] = [];
const renewals: string[] = [];
let lapsed = false;
const imageProxyRequests: string[] = [];
let imageSlowReady!: () => void;
const slowImageRequested = new Promise<void>((resolve) => {
	imageSlowReady = resolve;
});
let releaseSlowImage!: () => void;
const slowImageGate = new Promise<void>((resolve) => {
	releaseSlowImage = resolve;
});
let attachmentExpired = false;
let inlineReady!: () => void;
const inlineGate = new Promise<void>((resolve) => {
	inlineReady = resolve;
});
let slowReady!: () => void;
const slowRequested = new Promise<void>((resolve) => {
	slowReady = resolve;
});
let releaseSlow!: () => void;
const slowGate = new Promise<void>((resolve) => {
	releaseSlow = resolve;
});
const part = (
	messageId: string,
	path: string,
	mediaType: string,
	mediaSubtype: string,
	extra = {},
) => ({
	bodyPartId: path,
	partPath: path,
	mediaType,
	mediaSubtype,
	isMultipart: false,
	sizeOctets: 32,
	contentUrl: `/content/${messageId}/${path}?signature=${attachmentExpired ? "renewed" : "expired"}`,
	...extra,
});
const server = createServer(async (request, response) => {
	const path = new URL(request.url ?? "/", "http://localhost").pathname;
	const file = join(serving, path === "/" ? "index.html" : path);
	response.setHeader("Cache-Control", "no-cache");
	if (lapsed && /^\/(?:api|content)\//.test(path)) {
		// Access answers for the app while its edge session has lapsed.
		response.writeHead(302, { Location: "https://login.invalid/sign-in" });
		response.end();
	} else if (
		["/consent", "/device", "/apps", "/apps/connections"].includes(path)
	) {
		response.setHeader("Content-Type", "text/html");
		response.end(`<!doctype html><title>Host page</title><h1>${path}</h1>`);
	} else if (path === "/auth/renew") {
		// The login session renews the lapsed edge session and returns.
		renewals.push(path);
		lapsed = false;
		response.writeHead(302, {
			Location: new URL(request.url!, "http://localhost").searchParams.get(
				"to",
			)!,
		});
		response.end();
	} else if (path === "/auth/bfcache-away") {
		response.setHeader("Content-Type", "text/html");
		response.setHeader("Cache-Control", "max-age=600");
		response.end("<!doctype html><title>Outside the app</title>");
	} else if (path.startsWith("/content/")) {
		contentRequests.push(path);
		response.setHeader("X-Remit-Partition", tenant);
		response.setHeader("Cache-Control", "private, max-age=3600");
		response.setHeader("Content-Security-Policy", "sandbox");
		if (path === "/content/missing-mail/html") {
			response.writeHead(404).end();
		} else if (path.startsWith("/content/unsaved-mail/")) {
			// Provenance refuses to save these parts; they must still open online.
			response.setHeader("Cache-Control", "no-store");
			const html = path.endsWith("/html");
			response.setHeader(
				"Content-Type",
				html ? "text/html" : "application/pdf",
			);
			response.end(
				html ? "<p>Body that is never saved</p>" : "Unsaved attachment bytes\n",
			);
		} else if (path === "/content/reply-mail/html") {
			response.setHeader("Content-Type", "text/html");
			response.end("<p>Body of the reply delivered while reading</p>");
		} else if (path.endsWith("/html")) {
			response.setHeader("Content-Type", "text/html");
			response.end(
				path === "/content/refresh-mail/html"
					? "<p>Background downloaded body</p>"
					: '<p>Old downloaded body</p><img alt="first inline" src="cid:one"><img alt="second inline" src="cid:two"><!-- <img src="cid:unused"> --><script>"<img src=cid:unused>"</script><img alt="remote image" src="https://tracking.invalid/pixel?token=one"><img alt="refused image" src="https://tracking.invalid/pixel?token=refused">',
			);
		} else if (path.endsWith("/inline-a") || path.endsWith("/inline-b")) {
			if (path.endsWith("/inline-a")) await inlineGate;
			else inlineReady();
			response.setHeader("Content-Type", "image/png");
			response.end(
				Buffer.from(
					"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
					"base64",
				),
			);
		} else if (path.endsWith("/attachment")) {
			if (!attachmentExpired) {
				attachmentExpired = true;
				response.writeHead(403, { "x-remit-403-reason": "expired" });
				response.end("Expired signature");
			} else {
				response.setHeader("Content-Type", "application/pdf");
				response.end("Offline attachment bytes\n");
			}
		} else if (path.endsWith("/slow")) {
			slowReady();
			await slowGate;
			response.setHeader("Content-Type", "text/plain");
			response.end("Late private bytes");
		} else if (path.endsWith("/quota")) {
			response.setHeader("Content-Type", "text/plain");
			response.end("Quota probe");
		} else {
			response.writeHead(500);
			response.end("Unused CID must never be fetched");
		}
	} else if (path === "/api/image-proxy") {
		assert.equal(request.method, "POST");
		assert.equal(request.headers["content-type"], "text/plain;charset=UTF-8");
		const chunks: Buffer[] = [];
		for await (const chunk of request) chunks.push(Buffer.from(chunk));
		const destination = Buffer.concat(chunks).toString("utf8");
		imageProxyRequests.push(destination);
		if (destination.endsWith("token=refused")) {
			response.writeHead(404);
			response.end();
			return;
		}
		response.setHeader("X-Remit-Partition", tenant);
		if (destination.endsWith("token=slow")) {
			imageSlowReady();
			await slowImageGate;
		}
		response.setHeader("Content-Type", "image/png");
		response.setHeader("Cache-Control", "private, max-age=3600");
		response.end(
			Buffer.from(
				"iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
				"base64",
			),
		);
	} else if (path.startsWith("/api/")) {
		response.setHeader("Content-Type", "application/json");
		if (namesBuild) response.setHeader("X-Remit-Build", buildOf());
		if (!path.startsWith("/api/auth/") && path !== "/api/session")
			response.setHeader("X-Remit-Partition", tenant);
		if (path === "/api/session") {
			response.setHeader("Cache-Control", "no-store");
			if (sessionStatus === 302) response.setHeader("Location", "/sign-in");
			response.statusCode = sessionStatus;
			response.end(
				JSON.stringify(
					sessionStatus === 200
						? { partitionKey: tenant }
						: { error: "Session unavailable" },
				),
			);
		} else if (path === "/api/sidebar") {
			const { searchParams } = new URL(request.url!, "http://localhost");
			if (!searchParams.has("continuationToken"))
				response.end(
					JSON.stringify({
						...makeSidebar(
							[],
							[
								makeLabel({
									labelId: "saved-label",
									name: "Saved label",
								}),
							],
						),
						continuationToken: "folders",
					}),
				);
			else
				response.end(
					JSON.stringify(
						makeSidebar([
							makeMailbox({
								mailboxId: "mbx-inbox",
								fullPath: "INBOX",
								messageCount: 1,
								highWaterMarkUid: replyDelivered ? 2 : 1,
							}),
						]),
					),
				);
		} else if (path === "/api/accounts/acc-1/sync/status") {
			response.end(
				JSON.stringify({
					accountId: "acc-1",
					syncPhase: "complete",
					lastSyncAt: syncStamp,
					syncRequestedAt: syncStamp,
					mailboxes: [
						{
							mailboxId: "mbx-inbox",
							fullPath: "INBOX",
							phase: "complete",
							messagesTotal: 1,
							messagesSynced: 1,
							highWaterMarkUid: replyDelivered ? 2 : 1,
						},
					],
				}),
			);
		} else if (
			path === "/api/accounts/acc-1/sync" &&
			request.method === "POST"
		) {
			syncStamp = Math.max(syncStamp + 1, Date.now());
			if (replyPending) replyDelivered = true;
			response.end(
				JSON.stringify({
					triggered: true,
					message: "Sync requested",
					requestedAt: syncStamp,
				}),
			);
		} else if (path === "/api/mailboxes/mbx-inbox/threads") {
			response.end(
				JSON.stringify({
					items: refreshMessages.map((messageId) =>
						makeThreadMessage({ messageId, mailboxId: "mbx-inbox" }),
					),
					hasMore: false,
				}),
			);
		} else if (path === "/api/threads/thread-1/messages") {
			response.end(
				JSON.stringify({
					items: refreshMessages.map((messageId) =>
						makeThreadMessage({ messageId, mailboxId: "mbx-inbox" }),
					),
					hasMore: false,
				}),
			);
		} else if (path === "/api/threads/old-category-thread/messages") {
			response.end(
				JSON.stringify({
					items: replyDelivered ? [oldCategoryRow, replyRow] : [oldCategoryRow],
					hasMore: false,
				}),
			);
		} else if (path === "/api/threads" && inboxProbe) {
			response.end(
				JSON.stringify({ items: [oldCategoryRow], count: 0, hasMore: false }),
			);
		} else if (path === "/api/auth/get-session" && signedIn) {
			const at = new Date().toISOString();
			const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
			response.end(
				JSON.stringify({
					session: {
						id: "s1",
						userId: "u1",
						token: "t",
						expiresAt,
						createdAt: at,
						updatedAt: at,
					},
					user: {
						id: "u1",
						email: "reader@example.test",
						name: "Reader",
						emailVerified: true,
						createdAt: at,
						updatedAt: at,
					},
				}),
			);
		} else if (path === "/api/auth/sign-out") {
			signedIn = false;
			signOuts++;
			response.end(JSON.stringify({ success: true }));
		} else if (path.startsWith("/api/auth/")) response.end("null");
		else if (path.startsWith("/api/messages/")) {
			const messageId = path.split("/").at(-1)!;
			response.end(
				JSON.stringify({
					message: { messageId, mailboxId: "mbx-inbox", status: "active" },
					envelope: {
						messageId,
						subject:
							messageId === replyRow.messageId
								? replyRow.subject
								: messageId === "old-mail"
									? "Old retained mail"
									: messageId === "new-mail"
										? "New list page"
										: messageId,
						date: 0,
						from: [],
						to: [],
						cc: [],
						bcc: [],
						replyTo: [],
						sender: [],
					},
					flags: [],
					references: [],
					bodyParts:
						messageId === "old-mail"
							? [
									part(messageId, "html", "TEXT", "HTML"),
									part(messageId, "inline-a", "IMAGE", "PNG", {
										contentId: "<one>",
									}),
									part(messageId, "inline-b", "IMAGE", "PNG", {
										contentId: "two",
									}),
									part(messageId, "unused", "IMAGE", "PNG", {
										contentId: "unused",
									}),
									part(messageId, "attachment", "APPLICATION", "PDF", {
										disposition: "attachment",
										dispositionFilename: "report.pdf",
									}),
								]
							: messageId === "new-mail"
								? []
								: messageId === "unsaved-mail"
									? [
											part(messageId, "html", "TEXT", "HTML"),
											part(messageId, "file", "APPLICATION", "PDF", {
												disposition: "attachment",
												dispositionFilename: "unsaved.pdf",
											}),
										]
									: [part(messageId, "html", "TEXT", "HTML")],
				}),
			);
		} else if (path === "/api/config")
			response.end(
				JSON.stringify(
					makeConfig(
						[
							makeAccount({
								accountId: "acc-1",
								lastSyncAt: syncStamp,
								folderAppointments: [
									{
										role: "Inbox",
										mailboxId: "mbx-inbox",
										source: "Appointed",
									},
								],
							}),
						],
						{ buildCommit: buildOf() },
					),
				),
			);
		else if (path === "/api/settings")
			response.end(JSON.stringify(makeUserSettings()));
		else if (path === "/api/outbox/draft-misspelt")
			response.end(
				JSON.stringify({
					...draft,
					outboxMessageId: "draft-misspelt",
					textBody: "Saved mispelling",
					htmlBody: "<p>Saved mispelling</p>",
				}),
			);
		else if (path === "/api/outbox/draft-one") {
			if (request.method === "PATCH") {
				const chunks: Buffer[] = [];
				for await (const chunk of request) chunks.push(chunk);
				const body = JSON.parse(Buffer.concat(chunks).toString());
				pendingSubject = body.subject;
				await saveGate;
				savedSubject = body.subject;
				Object.assign(draft, body);
			}
			response.end(JSON.stringify(draft));
		} else
			response.end(
				JSON.stringify({ items: [], totalCount: 0, hasMore: false }),
			);
	} else if (path === "/index.html") {
		response.writeHead(308, { Location: "/" });
		response.end();
	} else if (path === "/sw.js" && heldWorker !== undefined) {
		response.setHeader("Content-Type", "application/javascript");
		response.end(heldWorker);
	} else if (path === "/config.js" && heldConfig !== undefined) {
		response.setHeader("Content-Type", "application/javascript");
		response.end(heldConfig);
	} else if (path === "/sw.js" && failInstall) {
		response.setHeader("Content-Type", "application/javascript");
		response.end(
			`${readFileSync(file, "utf8")}\nself.addEventListener("install", event => event.waitUntil(Promise.reject(new Error("Install failure probe"))));`,
		);
	} else if (existsSync(file) && extname(file)) {
		response.setHeader(
			"Content-Type",
			types[extname(file)] ?? "application/octet-stream",
		);
		const body = readFileSync(file);
		const etag = `"${createHash("sha256").update(body).digest("hex")}"`;
		response.setHeader("ETag", etag);
		if (request.headers["if-none-match"] === etag) {
			response.writeHead(304).end();
			return;
		}
		if (/^\/assets\/.*\.js$/.test(path)) sentScripts.push(path);
		response.end(body);
	} else if (extname(file)) {
		missingStatic.add(path);
		response.setHeader("Content-Type", "text/plain");
		response.writeHead(404);
		response.end("Not found");
	} else if (
		path.startsWith("/content/") ||
		path.startsWith("/auth/") ||
		path.startsWith("/cdn-cgi/")
	) {
		response.writeHead(401);
		response.end();
	} else {
		response.setHeader("Content-Type", "text/html");
		response.end(readFileSync(join(serving, "index.html")));
	}
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const address = server.address();
assert.ok(address && typeof address !== "string");
const origin = `http://127.0.0.1:${address.port}`;
const firefoxBrowser = await firefox.launch();
try {
	const context = await firefoxBrowser.newContext();
	const page = await context.newPage();
	const threadRequests: string[] = [];
	page.on("request", (request) => {
		if (new URL(request.url()).pathname === "/api/threads")
			threadRequests.push(request.url());
	});
	page.on("console", (message) => console.log("Firefox:", message.text()));
	page.on("pageerror", (error) =>
		console.log("Firefox page error:", error.message),
	);
	await page.goto(`${origin}/mail/inbox`);
	await page.waitForFunction(
		() => navigator.serviceWorker.controller !== null,
		null,
		{ timeout: 30_000 },
	);
	await page.waitForLoadState("networkidle");
	assert.equal(threadRequests.length, 2, "one list page and one unread count");
	await page.evaluate(() =>
		navigator.serviceWorker.dispatchEvent(new Event("controllerchange")),
	);
	await page.waitForLoadState("networkidle");
	assert.equal(
		threadRequests.length,
		2,
		"controllerchange must not refetch the inbox",
	);
	await page.getByText("Old category mail", { exact: true }).click();
	await page.waitForURL("**/mail/inbox/old-category-thread/old-category-mail");
	await page
		.getByRole("heading", { name: "Old category mail", exact: true })
		.waitFor();
	assert.equal(
		threadRequests.length,
		2,
		"selecting old mail needs no second listing",
	);
	await page.evaluate(() => {
		localStorage.setItem("pwa-offline-test", "yes");
		localStorage.setItem("remit:offline", "yes");
	});
	await page.goto(`${origin}/settings/advanced`);
	await page
		.getByRole("button", { name: "Remove downloads", exact: true })
		.waitFor();
	await page.waitForFunction(() => !!window.pwaTest.offline()?.state.partition);
	assert.doesNotMatch(
		await page.locator("body").innerText(),
		/Background refresh|Could not save downloads/i,
	);
	console.log(
		"Firefox PWA installation, old category selection and background refresh silence OK",
	);
	await context.close();
	inboxProbe = false;

	failInstall = true;
	const failedContext = await firefoxBrowser.newContext();
	const failed = await failedContext.newPage();
	await failed.addInitScript(() => {
		localStorage.setItem("pwa-offline-test", "yes");
		localStorage.setItem("remit:offline", "yes");
	});
	const warnings: string[] = [];
	const errors: string[] = [];
	failed.on("console", (message) => {
		if (message.text().startsWith("Service worker unavailable"))
			warnings.push(message.text());
	});
	failed.on("pageerror", (error) => errors.push(error.message));
	// No worker checks a binding here, so the page keeps its own checks.
	const bound: string[] = [];
	failed.on("request", (request) => {
		if (request.headers()["x-remit-binding"]) bound.push(request.url());
	});
	const warned = failed.waitForEvent("console", {
		predicate: (message) =>
			message.text().startsWith("Service worker unavailable"),
		timeout: 30_000,
	});
	await Promise.all([failed.goto(`${origin}/downloads/old-mail`), warned]);
	await failed.waitForFunction(() => !!window.pwaTest);
	await failed.waitForFunction(
		() => !!window.pwaTest.offline()?.state.partition,
	);
	await failed.getByRole("heading", { name: "Old retained mail" }).waitFor();
	await failed
		.frameLocator('iframe[title="Email content"]')
		.getByText("Old downloaded body", { exact: true })
		.waitFor();
	await failed.getByRole("button", { name: "Load once", exact: true }).click();
	await failed.waitForFunction(() => {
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
	const downloaded = failed.waitForEvent("download");
	await failed
		.getByRole("button", { name: "Download report.pdf", exact: true })
		.click();
	const download = await downloaded;
	assert.equal(download.suggestedFilename(), "report.pdf");
	const attachmentPath = await download.path();
	assert.ok(attachmentPath);
	assert.equal(
		readFileSync(attachmentPath, "utf8"),
		"Offline attachment bytes\n",
	);
	assert.doesNotMatch(
		await failed.locator("body").innerText(),
		/Reload after offline support finishes installing|Could not save downloads/,
	);
	assert.equal(warnings.length, 1);
	assert.deepEqual(errors, []);
	assert.deepEqual(bound, [], "an uncontrolled page sends no binding");
	assert.equal(await failed.getByTestId("fatal-error-overlay").count(), 0);
	assert.equal(
		await failed.evaluate(() => document.documentElement.inert),
		false,
	);
	assert.equal(
		await failed.evaluate(() => navigator.serviceWorker.controller),
		null,
	);
	assert.deepEqual(errors, []);
	assert.equal(await failed.getByTestId("fatal-error-overlay").count(), 0);
	await failedContext.close();
	contentRequests.length = 0;
	imageProxyRequests.length = 0;
	attachmentExpired = false;
	failInstall = false;
	console.log(
		"Firefox failed install OK: usable app, one warning, no unhandled rejection or fatal",
	);
} finally {
	await firefoxBrowser.close();
}
/** The real AWS client sends each uncaught error once, without its ids. */
const testMonitoring = async (browser: Browser) => {
	const context = await browser.newContext({ serviceWorkers: "block" });
	const errors: { message: string; details: string }[] = [];
	await context.route("**/config.js", (route) =>
		route.fulfill({
			contentType: "application/javascript",
			body: `${readFileSync(join(dist, "config.js"), "utf8")}window.__REMIT_CONFIG__.rum = { appMonitorId: "monitor", identityPoolId: "eu-west-1:pool" };`,
		}),
	);
	await context.route(/\.amazonaws\.com\//, (route) => {
		const sent = route.request().postDataBuffer() ?? Buffer.from("{}");
		const body = JSON.parse(
			(sent[0] === 0x1f ? gunzipSync(sent) : sent).toString(),
		);
		for (const { type, details } of body.RumEvents ?? [])
			if (type === "com.amazon.rum.js_error_event")
				errors.push({ message: JSON.parse(details).message, details });
		return route.fulfill({
			headers: {
				"Access-Control-Allow-Origin": "*",
				"Access-Control-Allow-Headers": "*",
			},
			json: {
				IdentityId: "identity",
				Token: "token",
				Credentials: {
					AccessKeyId: "id",
					SecretKey: "secret",
					SessionToken: "token",
					Expiration: Date.now() / 1000 + 3600,
				},
			},
		});
	});
	const page = await context.newPage();
	const client = page.waitForResponse(/\/assets\/aws-rum-/);
	await page.goto(origin);
	await client;
	await page.evaluate(() => {
		setTimeout(() => {
			throw new Error("Thrown at /messages/secret1");
		});
		void Promise.reject(new Error("Rejected at /messages/secret2"));
	});
	const probes = () =>
		errors.filter(({ message }) => /Thrown|Rejected/.test(message));
	// The client sends every five seconds.
	for (
		const end = Date.now() + 15_000;
		probes().length < 2 && Date.now() < end;
	)
		await page.waitForTimeout(100);
	assert.deepEqual(
		probes()
			.map(({ message }) => message)
			.sort(),
		["Rejected at [redacted]", "Thrown at [redacted]"],
	);
	assert.doesNotMatch(JSON.stringify(errors), /secret\d/);
	await context.close();
	console.log("Monitoring OK: each uncaught error once, without its ids.");
};
const browser = await chromium.launch({
	headless: true,
	channel: "chromium",
	args: ["--no-sandbox"],
	ignoreDefaultArgs: ["--disable-back-forward-cache"],
});
try {
	// One at a time: two builds at once run a 4 GB box out of memory.
	await build(next, "two");
	await build(unchanged, "one");
	const scriptsOf = (outDir: string) =>
		readdirSync(join(outDir, "assets")).filter((name) => name.endsWith(".js"));
	assert.deepEqual(
		scriptsOf(unchanged),
		scriptsOf(dist),
		"a build that differs only in its commit and time keeps every script name",
	);
	assert.notDeepEqual(scriptsOf(next), scriptsOf(dist));

	// A release that changes no script still reaches the tabs that are open, one
	// with typed text only once that text is gone, and no script is sent again.
	const quiet = await browser.newContext();
	const reading = await quiet.newPage();
	await reading.goto(origin);
	await reading.waitForFunction(() => !!navigator.serviceWorker.controller);
	const typing = await quiet.newPage();
	await typing.goto(`${origin}/settings/labels`);
	const typed = typing.getByRole("textbox", { name: "Label name" });
	await typed.fill("Typed during the release");
	assert.match(
		scriptsOf(dist)
			.filter((name) => !sentScripts.includes(`/assets/${name}`))
			.join(),
		/^aws-rum-[^,]+$/,
		"without a monitor the page and the worker leave only its client out",
	);
	serving = unchanged;
	sentScripts.length = 0;
	namesBuild = true;
	await reading.evaluate(() => window.dispatchEvent(new Event("online")));
	await reading.waitForFunction(
		() => window.pwaTest?.version === "consumer-pwa-v1-again",
		null,
		takeover,
	);
	namesBuild = false;
	await recoveryDecided(typing);
	assert.equal(await typed.inputValue(), "Typed during the release");
	await typed.fill("");
	await typing.waitForFunction(
		() => window.pwaTest?.version === "consumer-pwa-v1-again",
	);
	assert.deepEqual(sentScripts, [], "no script is downloaded again");
	await quiet.close();
	serving = dist;
	await testMonitoring(browser);
	await testBackgroundRefresh(origin, (...messageIds) => {
		refreshMessages = messageIds;
	});
	const context = await browser.newContext({ serviceWorkers: "allow" });
	const first = await context.newPage();
	await first.goto(origin);
	await first.waitForFunction(
		() => navigator.serviceWorker.controller !== null,
	);
	await first.waitForFunction(() => "pwaTest" in window);
	assert.equal(
		await first.evaluate(() => sessionStorage.getItem("pwa-loads")),
		"1",
		"first control of the matching build needs no reload",
	);
	const second = await context.newPage();
	await second.goto(origin);
	await second.waitForFunction(() => "pwaTest" in window);
	const hostPage = await context.newPage();
	for (const path of ["/consent", "/device", "/apps", "/apps/connections"]) {
		const response = await hostPage.goto(`${origin}${path}`);
		assert.equal(response?.status(), 200, path);
		assert.equal(response?.fromServiceWorker(), false, path);
		assert.equal(await hostPage.locator("h1").textContent(), path);
		assert.equal(
			await hostPage.evaluate(() => !!navigator.serviceWorker.controller),
			true,
		);
	}
	for (const path of [
		"/icons/missing.png",
		"/assets/missing.js",
		"/missing.webmanifest",
		"/missing-sw.js",
	]) {
		const response = await hostPage.goto(`${origin}${path}`);
		assert.equal(response?.status(), 404, path);
		assert.equal(response?.fromServiceWorker(), false, path);
		assert.equal(await hostPage.locator("body").textContent(), "Not found");
		assert.equal(
			await hostPage.evaluate(() => !!navigator.serviceWorker.controller),
			true,
		);
	}
	await hostPage.close();
	await context.setOffline(true);
	for (const page of [first, second]) {
		assert.deepEqual(
			await page.evaluate(
				async (urls) =>
					Promise.all(urls.map(async (url) => (await fetch(`/${url}`)).ok)),
				assets,
			),
			assets.map(() => true),
		);
	}
	const lazyRoute = assets.find((file) => file.startsWith("assets/accounts-"));
	assert.ok(lazyRoute);
	assert.equal(
		await second.evaluate(
			async (url) => Object.keys(await import(`/${url}`)).length > 0,
			lazyRoute,
		),
		true,
	);
	const navigation = await second.goto(`${origin}/settings/accounts`);
	assert.equal(navigation?.status(), 200);
	await second.waitForFunction(() => "pwaTest" in window);
	// Authentication and private endpoints must still fail offline.
	assert.equal(
		await second.evaluate(async () => {
			try {
				await fetch("/api/config");
				return true;
			} catch {
				return false;
			}
		}),
		false,
	);
	await context.setOffline(false);
	// The precache leaves the dictionaries out, so the composer fetches them.
	const misspelt = await context.newPage();
	await misspelt.goto(`${origin}/mail/outbox/compose/draft-misspelt`);
	await misspelt.waitForFunction(
		() => (CSS.highlights.get("spell-error")?.size ?? 0) > 0,
	);
	await misspelt.close();
	// An open mail is a frame of this origin, which the worker counts as a client
	// that never answers.
	await first.goto(
		`${origin}/mail/inbox/old-category-thread/old-category-mail`,
	);
	await first
		.frameLocator('iframe[title="Email content"]')
		.getByText("Old downloaded body", { exact: true })
		.waitFor();
	await second.goto(`${origin}/mail/outbox/compose/draft-one`);
	await second.locator("[data-subject-field]").waitFor();
	const suspended = await context.newPage();
	await suspended.goto(`${origin}/settings/labels`);
	const label = suspended.getByRole("textbox", { name: "Label name" });
	await label.fill("Typed before the tab was suspended");
	const suspension = await context.newCDPSession(suspended);
	await suspension.send("Debugger.enable");
	await suspension.send("Debugger.pause");
	let reloadsFirst = 0;
	let reloadsSecond = 0;
	first.on("load", () => {
		reloadsFirst++;
	});
	second.on("load", () => {
		reloadsSecond++;
	});
	// A second deployment has its own shell cache and a different worker script.
	serving = next;
	await second
		.locator("[data-subject-field]")
		.fill("The edit just before closing");
	// The release reaches the open tab on the poll it sends anyway.
	namesBuild = true;
	await first.evaluate(() => window.dispatchEvent(new Event("online")));
	await first.waitForFunction(
		() => window.pwaTest?.version === "consumer-pwa-v2",
		null,
		takeover,
	);
	namesBuild = false;
	assert.equal(reloadsFirst, 1);
	assert.equal(reloadsSecond, 0, "an open composer keeps its own tab");
	assert.equal(
		await second.locator("[data-subject-field]").inputValue(),
		"The edit just before closing",
	);
	await second.getByRole("button", { name: "Close", exact: true }).click();
	await second.locator("[data-subject-field]").waitFor({ state: "detached" });
	await recoveryDecided(second);
	assert.equal(pendingSubject, "The edit just before closing");
	assert.equal(savedSubject, undefined);
	assert.equal(reloadsSecond, 0, "an in-flight save must finish before reload");
	assert.ok(
		await first.evaluate(
			async () =>
				(await caches.keys()).filter((key) => key.startsWith("remit-shell-"))
					.length >= 2,
		),
	);
	finishSave();
	await second.waitForFunction(
		() =>
			(window as unknown as { pwaTest: { version: string } }).pwaTest
				?.version === "consumer-pwa-v2",
	);
	assert.equal(savedSubject, "The edit just before closing");
	assert.equal(reloadsFirst, 1);
	assert.equal(reloadsSecond, 1);
	assert.equal(
		await first.evaluate(() => document.documentElement.inert),
		false,
	);
	assert.equal(
		await second.evaluate(() => document.documentElement.inert),
		false,
	);
	await suspension.send("Debugger.disable");
	await recoveryDecided(suspended);
	assert.equal(
		await suspended.evaluate(() => window.pwaTest.version),
		"consumer-pwa-v1",
	);
	assert.equal(await label.inputValue(), "Typed before the tab was suspended");
	await label.fill("");
	await suspended.waitForFunction(
		() => window.pwaTest?.version === "consumer-pwa-v2",
	);
	await context.close();

	// HTML A can finish booting after deployment B. The first claim must not
	// discard edits, and a chunk failure must recover even when update() is a no-op.
	serving = dist;
	const staleContext = await browser.newContext();
	await staleContext.addInitScript(() => {
		const register = navigator.serviceWorker.register.bind(
			navigator.serviceWorker,
		);
		navigator.serviceWorker.register = async (...args) => {
			await new Promise<void>((resolve) => {
				window.allowPwaRegistration = resolve;
			});
			return register(...args);
		};
	});
	const stale = await staleContext.newPage();
	await stale.goto(origin);
	await stale.waitForFunction(
		() => !!window.allowPwaRegistration && !!window.pwaTest,
	);
	await stale.waitForLoadState("networkidle");
	await stale.evaluate(() => {
		window.pwaTest.dirty = true;
	});
	serving = next;
	await stale.evaluate(() => window.allowPwaRegistration?.());
	await stale.waitForFunction(() => !!navigator.serviceWorker.controller);
	assert.equal(
		await stale.evaluate(() => window.pwaTest.version),
		"consumer-pwa-v1",
	);
	await stale.evaluate(() => window.pwaTest.loadProbe());
	const probe = assets.find((file) => file.startsWith("assets/lazy-probe-"));
	assert.ok(
		probe && missingStatic.has(`/${probe}`),
		`the old lazy chunk must actually fail against deployment B: ${JSON.stringify({ probe, missing: [...missingStatic], document: await stale.evaluate(() => window.pwaTest.version), caches: await stale.evaluate(() => caches.keys()) })}`,
	);
	assert.equal(
		await stale.evaluate(
			async () => !!(await navigator.serviceWorker.getRegistration())?.waiting,
		),
		false,
	);
	assert.equal(
		await stale.evaluate(() => sessionStorage.getItem("pwa-loads")),
		"1",
	);
	await stale.evaluate(() => {
		window.pwaTest.dirty = false;
	});
	await stale.waitForFunction(
		() => window.pwaTest?.version === "consumer-pwa-v2",
	);
	assert.equal(
		await stale.evaluate(() => sessionStorage.getItem("pwa-loads")),
		"2",
	);
	await staleContext.close();

	// Restore the same dirty document from BFCache. Its resumed scheduler must
	// activate the waiting worker once the draft is safe.
	serving = dist;
	const restoredContext = await browser.newContext();
	const restored = await restoredContext.newPage();
	const diagnostics = await restoredContext.newCDPSession(restored);
	await diagnostics.send("Page.enable");
	diagnostics.on("Page.backForwardCacheNotUsed", (event) =>
		console.log("BFCache not restored:", JSON.stringify(event)),
	);
	await restored.goto(origin);
	await restored.waitForFunction(
		() => !!navigator.serviceWorker.controller && !!window.pwaTest,
	);
	assert.equal(
		await restored.evaluate(() => sessionStorage.getItem("pwa-loads")),
		"1",
	);
	await restored.evaluate(() => {
		window.pwaTest.dirty = true;
		window.addEventListener("pageshow", (event) => {
			if (event.persisted) console.debug("remit-test:bfcache-restored");
		});
	});
	const other = await restoredContext.newPage();
	// Keep the old worker in use without a second coordinator's polling: only the
	// restored document can ask the new worker to take over.
	await other.goto(`${origin}/auth/bfcache-away`);
	serving = next;
	await other.evaluate(async () => {
		window.pwaRegistration = await navigator.serviceWorker.getRegistration();
		await window.pwaRegistration?.update();
	});
	await other.waitForFunction(() => !!window.pwaRegistration?.waiting);
	await restored.goto(
		`${origin.replace("127.0.0.1", "localhost")}/auth/bfcache-away`,
	);
	// BFCache emits pageshow, not load. Wait outside the renderer until that
	// event, so a CDP evaluation cannot evict a still-frozen document.
	const shown = restored.waitForEvent("console", {
		predicate: (message) => message.text() === "remit-test:bfcache-restored",
	});
	await restored.goBack({ waitUntil: "commit" });
	await shown;
	assert.equal(await restored.evaluate(() => window.pwaTest.restored), true);
	assert.equal(
		await restored.evaluate(() => sessionStorage.getItem("pwa-loads")),
		"1",
		"BFCache must restore the original document",
	);
	assert.equal(await restored.evaluate(() => window.pwaTest.dirty), true);
	// One round of its five-second check: a dirty document does not ask.
	await restored.waitForTimeout(6000);
	assert.equal(
		await restored.evaluate(
			async () => !!(await navigator.serviceWorker.getRegistration())?.waiting,
		),
		true,
	);
	await restored.evaluate(() => {
		window.pwaTest.dirty = false;
	});
	await restored.waitForFunction(
		() => window.pwaTest?.version === "consumer-pwa-v2",
		null,
		takeover,
	);
	assert.equal(
		await restored.evaluate(() => sessionStorage.getItem("pwa-loads")),
		"2",
	);
	await restoredContext.close();

	// The network serves `reauth=1`, so a reload cannot cure a mismatch with the
	// worker in place. Each mismatch gets one reload, and none without a stored claim.
	// The older worker also answers `config.js`, so that page runs one build's scripts
	// with the other build's name, and must not take that name for its own.
	heldWorker = worker;
	const tabs = await Promise.all(
		["working", "full", "unavailable"].map(async (storage) => {
			const context = await browser.newContext();
			await context.addInitScript((storage) => {
				const Channel = MessageChannel;
				window.MessageChannel = class extends Channel {
					constructor() {
						super();
						// A task later the page has acted on the reply, and a page that
						// reloads is inert.
						this.port1.addEventListener("message", ({ data }) =>
							setTimeout(() => {
								if (
									String(data).startsWith("remit-shell-") &&
									!document.documentElement.inert
								)
									window.settledWorker = data;
							}),
						);
					}
				};
				if (storage === "full")
					Storage.prototype.setItem = () => {
						throw new DOMException("Full", "QuotaExceededError");
					};
				if (storage === "unavailable")
					Object.defineProperty(window, "sessionStorage", {
						get() {
							throw new DOMException("Unavailable", "SecurityError");
						},
					});
			}, storage);
			const page = await context.newPage();
			let loads = 0;
			page.on("request", (request) => {
				if (
					request.isNavigationRequest() &&
					new URL(request.url()).searchParams.get("reauth") === "1"
				)
					loads++;
			});
			return {
				storage,
				context,
				page,
				settle: async (expected: number, worker: string, message: string) => {
					await page
						.waitForFunction(
							(worker) => window.settledWorker?.includes(worker),
							worker,
							{ timeout: 15_000 },
						)
						.finally(() =>
							console.log(`${storage} storage, ${message}: ${loads} loads`),
						);
					assert.equal(loads, expected, `${storage} storage, ${message}`);
					assert.deepEqual(
						await page.evaluate(() => ({
							scripts: window.pwaTest.scripts,
							inert: document.documentElement.inert,
						})),
						{
							scripts: "two",
							inert: false,
						},
						`${storage} storage, ${message}`,
					);
				},
			};
		}),
	);
	serving = dist;
	await Promise.all(
		tabs.map(async ({ page, storage }) => {
			await page.goto(origin);
			await page.waitForFunction(() => !!navigator.serviceWorker.controller);
			assert.equal(
				await page.evaluate(() =>
					Promise.resolve()
						.then(() => sessionStorage.setItem("probe", ""))
						.then(
							() => "working",
							(error: DOMException) => error.message.toLowerCase(),
						),
				),
				storage,
			);
		}),
	);
	serving = next;
	await Promise.all(
		tabs.map(async ({ storage, page, settle }) => {
			const stored = storage === "working";
			await page.goto(`${origin}/mail/inbox?reauth=1`);
			await settle(
				stored ? 2 : 1,
				"consumer-pwa-v1",
				"older worker held in place",
			);
			await page.reload();
			await settle(stored ? 3 : 2, "consumer-pwa-v1", "reloaded by hand");
		}),
	);
	// A release that changes no script: only its worker and its `config.js` differ.
	[heldWorker, heldConfig] = ["sw.js", "config.js"].map((file) =>
		readFileSync(join(next, file), "utf8").replaceAll(
			"consumer-pwa-v2",
			"consumer-pwa-v3",
		),
	);
	await Promise.all(
		tabs.map(async ({ storage, context, page, settle }) => {
			await page.evaluate(async () => {
				await (await navigator.serviceWorker.getRegistration())?.update();
			});
			await settle(
				storage === "working" ? 4 : 2,
				"consumer-pwa-v3",
				"another worker took over",
			);
			await context.close();
		}),
	);
	heldWorker = undefined;
	heldConfig = undefined;
	await testOfflineChoice(browser, origin, {
		signIn: (value) => {
			signedIn = value;
		},
		signOuts: () => signOuts,
		serveNext: (upgraded) => {
			serving = upgraded ? next : dist;
		},
	});
	await testOfflineReading(origin, {
		signIn: (value) => {
			signedIn = value;
		},
		queueReply: () => {
			replyPending = true;
		},
		setSession: (key, status = 200) => {
			tenant = key;
			sessionStatus = status;
		},
		contentRequests,
		imageProxyRequests,
		renewals,
		setLapsed: (on) => {
			lapsed = on;
		},
		draftText: () => draft.textBody,
		slowImageRequested,
		releaseSlowImage,
		slowRequested,
		releaseSlow,
	});
	console.log(
		"PWA consumer OK: offline chunks, deferred composer save, unavailable/full session storage, stale first control, BFCache restoration, one reload per mismatch.",
	);
} finally {
	inlineReady();
	releaseSlowImage();
	releaseSlow();
	finishSave();
	await browser.close();
	await new Promise<void>((resolve, reject) =>
		server.close((error) => (error ? reject(error) : resolve())),
	);
}
