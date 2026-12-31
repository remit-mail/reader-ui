/**
 * The published Storybook, exercised where it is actually published: under a
 * path prefix. GitHub Pages serves this build from `/reader-ui/` and its pull
 * request previews from deeper still, and a URL the preview writes from the
 * document root resolves off that prefix and 404s. MSW is the one that bites —
 * its service worker fails to register, the loader rejects, and every story in
 * the index renders Storybook's error box instead of a component.
 *
 * The story suite next door serves Storybook at the root, so it agrees with a
 * root-absolute URL and cannot see this. Hence a second lane that builds the
 * static output the deploy builds and serves it behind a prefix.
 *
 * The same build carries what needs a real finger: a story's play function
 * dispatches events straight at an element, so it cannot tell that a list is
 * painted behind the surface it opened from, or where a press puts the caret.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, relative, resolve, sep } from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import {
	type Browser,
	type BrowserContextOptions,
	chromium,
	devices,
	type Locator,
	type Page,
} from "playwright";

const workbench = fileURLToPath(new URL("..", import.meta.url));
const output = join(workbench, "storybook-static");

// Deep enough to catch a URL that is right only one segment up, which is the
// shape a pull request preview is published under.
const prefix = "/reader-ui/pr/1234";

const mimeTypes: Record<string, string> = {
	".css": "text/css",
	".html": "text/html",
	".js": "text/javascript",
	".json": "application/json",
	".map": "application/json",
	".mjs": "text/javascript",
	".png": "image/png",
	".svg": "image/svg+xml",
	".wasm": "application/wasm",
	".woff2": "font/woff2",
};

const buildStorybook = (): Promise<void> =>
	new Promise((settle, fail) => {
		const build = spawn("npm", ["run", "build-storybook"], {
			cwd: workbench,
			stdio: "inherit",
		});
		build.on("error", fail);
		build.on("exit", (code) =>
			code === 0
				? settle()
				: fail(new Error(`build-storybook exited with ${code}`)),
		);
	});

/**
 * The script with the rules for a quote, which the composer asks for when there
 * is something to quote. A test holds its request or refuses it.
 */
const quoteScript = /\/assets\/quoted-message-[^/]+\.js$/;
let answerQuoteScript = async (): Promise<boolean> => true;

/**
 * Pages, near enough: the build under a prefix, and nothing outside it.
 */
const servePrefixed = (): Promise<Server> => {
	const server = createServer(async (request, response) => {
		const path = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
		if (quoteScript.test(path) && !(await answerQuoteScript())) {
			response.writeHead(503).end("not now");
			return;
		}
		if (path !== prefix && !path.startsWith(`${prefix}/`)) {
			response.writeHead(404).end("outside the deploy prefix");
			return;
		}

		const within = path.slice(prefix.length) || "/";
		const file = resolve(
			output,
			`.${within.endsWith("/") ? `${within}index.html` : within}`,
		);
		const escapes = relative(output, file).startsWith(`..${sep}`);
		if (escapes) {
			response.writeHead(403).end("outside the build");
			return;
		}

		readFile(file).then(
			(body) => {
				response.writeHead(200, {
					"content-type":
						mimeTypes[extname(file)] ?? "application/octet-stream",
				});
				response.end(body);
			},
			() => response.writeHead(404).end("not in the build"),
		);
	});
	return new Promise((settle) =>
		server.listen(0, "127.0.0.1", () => settle(server)),
	);
};

type StoryIndex = {
	entries: Record<string, { id: string; importPath: string; type: string }>;
};

const storiesToLoad = async (): Promise<readonly string[]> => {
	const index = JSON.parse(
		await readFile(join(output, "index.json"), "utf8"),
	) as StoryIndex;
	const stories = Object.values(index.entries).filter(
		(entry) => entry.type === "story",
	);
	const first = stories[0];
	const calendar = stories.find(
		(entry) => entry.importPath === "./src/calendar/screen/screen.stories.tsx",
	);
	assert.ok(first, "the built index holds no stories");
	assert.ok(calendar, "the built index holds no calendar route stories");
	return [first.id, calendar.id];
};

/**
 * A finger, through the browser's own input: Base UI follows touch events. They
 * carry their own clock, so a slow machine doesn't turn a flick into a slow
 * drag. `rest` lifts the finger only after it has stopped, so the distance alone
 * decides.
 */
const drag = async (
	page: Page,
	from: { x: number; y: number },
	dy: number,
	{ moves = 10, rest = false } = {},
): Promise<void> => {
	const cdp = await page.context().newCDPSession(page);
	let timestamp = Date.now() / 1000;
	const send = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
		cdp.send("Input.dispatchTouchEvent", {
			type,
			touchPoints: y === undefined ? [] : [{ x: from.x, y }],
			timestamp,
		});
	await send("touchStart", from.y);
	for (let move = 1; move <= moves; move++) {
		timestamp += 0.008;
		await send("touchMove", from.y + (dy * move) / moves);
	}
	if (rest) timestamp += 0.15;
	await send("touchEnd");
	await cdp.detach();
};

const centreOf = async (element: Locator) => {
	const box = await element.boundingBox();
	assert.ok(box, `no ${element} on the page`);
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const centre = (page: Page, role: "button" | "heading", name: string) =>
	centreOf(page.getByRole(role, { name, exact: true }));

interface Point {
	x: number;
	y: number;
}

type Path = (part: number) => Point;

const line =
	(from: Point, to: Point): Path =>
	(part) => ({
		x: from.x + (to.x - from.x) * part,
		y: from.y + (to.y - from.y) * part,
	});

/** A right thumb scrolling back up: it starts sideways and ends downwards. */
const arc =
	(first: number, last: number) =>
	(from: Point): Path =>
	(part) => {
		const [turn, start] = [first + (last - first) * part, first].map(
			(degrees) => (degrees * Math.PI) / 180,
		);
		return {
			x: from.x + 330 * (Math.cos(turn) - Math.cos(start)),
			y: from.y + 330 * (Math.sin(turn) - Math.sin(start)),
		};
	};

/** Drags a real finger over the page and answers how to let go of it. */
const fingerOn = async (page: Page) => {
	const finger = await page.context().newCDPSession(page);
	const touch = (type: "touchStart" | "touchMove" | "touchEnd", at?: Point) =>
		finger.send("Input.dispatchTouchEvent", {
			type,
			touchPoints: at ? [at] : [],
		});
	return async (path: Path, pressFor = 0, every = 16) => {
		await touch("touchStart", path(0));
		await page.waitForTimeout(pressFor);
		for (let step = 1; step <= 20; step++) {
			await touch("touchMove", path(step / 20));
			await page.waitForTimeout(every);
		}
		// Held still, so that it is no flick.
		await page.waitForTimeout(100);
		return () => touch("touchEnd");
	};
};

const phone = {
	viewport: { width: 390, height: 844 },
	hasTouch: true,
	isMobile: true,
};

const expectInView = async (row: Locator, inView: boolean): Promise<void> => {
	const seen = await row.evaluate(
		(element) =>
			new Promise<boolean>((settle) =>
				new IntersectionObserver(([entry], observer) => {
					observer.disconnect();
					settle(entry?.isIntersecting === true);
				}).observe(element),
			),
	);
	assert.equal(seen, inView);
};

describe("the Storybook build published under a path prefix", () => {
	let server: Server;
	let browser: Browser;
	let origin: string;

	before(async () => {
		await buildStorybook();
		server = await servePrefixed();
		origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
		// Android calls a touch a scroll after 8px, and desktop Chromium after 15px.
		browser = await chromium.launch({ args: ["--touch-slop-distance=8"] });
	});

	after(async () => {
		await browser?.close();
		await new Promise((settle) => server?.close(settle) ?? settle(undefined));
	});

	it("registers MSW's worker and renders its stories", async () => {
		for (const id of await storiesToLoad()) {
			// Its own context per story: a service worker registered by one page
			// would otherwise stay active and answer for the next.
			const context = await browser.newContext();
			const page = await context.newPage();
			const missed: string[] = [];
			page.on("response", (response) => {
				if (response.status() >= 400)
					missed.push(`${response.status()} ${response.url()}`);
			});

			await page.goto(`${origin}${prefix}/iframe.html?id=${id}&viewMode=story`);
			await page.waitForFunction(
				() =>
					document.body.classList.contains("sb-show-errordisplay") ||
					(document.querySelector("#storybook-root")?.childElementCount ?? 0) >
						0,
				undefined,
				{ timeout: 60_000 },
			);

			const failure = await page.evaluate(() =>
				document.body.classList.contains("sb-show-errordisplay")
					? `${document.querySelector("#error-message")?.textContent ?? ""} ${document.querySelector("#error-stack")?.textContent ?? ""}`.trim()
					: "",
			);
			assert.equal(
				failure,
				"",
				`${id} failed to render under ${prefix}\n${failure}\nrequests that missed:\n${missed.join("\n")}`,
			);

			const worker = await page.evaluate(async () => {
				const registration = await navigator.serviceWorker.getRegistration();
				return (
					registration?.active?.scriptURL ??
					registration?.installing?.scriptURL ??
					""
				);
			});
			assert.equal(
				worker,
				`${origin}${prefix}/mockServiceWorker.js`,
				`${id} registered no MSW worker under ${prefix}; requests that missed:\n${missed.join("\n")}`,
			);

			await context.close();
		}
	});

	describe("a reply or a forward whose quote script is late or missing", () => {
		const written = "Please read this one first.";

		const openCompose = async (story: "reply" | "forward") => {
			const context = await browser.newContext();
			const page = await context.newPage();
			const saved: { textBody?: string; htmlBody?: string }[] = [];
			const dispatched: string[] = [];
			page.on("request", (request) => {
				const path = new URL(request.url()).pathname;
				if (request.method() === "GET" || !path.includes("/api/outbox")) return;
				if (path.endsWith("/send")) dispatched.push(path);
				else saved.push(request.postDataJSON());
			});
			await page.goto(
				`${origin}${prefix}/iframe.html?id=mail-compose--${story}&viewMode=story`,
			);
			return { page, saved, dispatched };
		};
		const quote = (page: Page) =>
			page.getByRole("button", { name: "Ada Fennimore wrote:" });
		const pressSend = (page: Page) =>
			page.getByRole("button", { name: "Send", exact: true }).click();
		const sending = (page: Page) =>
			page.waitForRequest((request) =>
				new URL(request.url()).pathname.endsWith("/send"),
			);
		const times = (text: string | undefined, part: string) =>
			(text ?? "").split(part).length - 1;

		it("holds Send until the script is there", async () => {
			let release = () => {};
			const gate = new Promise<boolean>((settle) => {
				release = () => settle(true);
			});
			answerQuoteScript = () => gate;
			const { page, saved, dispatched } = await openCompose("reply");

			await page
				.getByRole("button", { name: "Remove ada@acme.example" })
				.waitFor();
			await page.getByTestId("compose-body").waitFor();
			await pressSend(page);
			await page
				.getByText("Loading the message you're quoting.")
				.first()
				.waitFor();
			assert.deepEqual(dispatched, []);
			assert.equal(await quote(page).count(), 0);

			release();
			await quote(page).waitFor();
			const leaves = sending(page);
			await pressSend(page);
			await leaves;
			assert.match(saved.at(-1)?.textBody ?? "", /wrote:\n> /);
			await page.context().close();
		});

		it("says how to get the quote when the script fails, and keeps what was written", async () => {
			answerQuoteScript = async () => false;
			const { page, saved } = await openCompose("forward");

			const missing = page.getByTestId("compose-quote-failed");
			await missing
				.getByText("reload the page and start a new forward")
				.waitFor();
			assert.equal(await missing.getByRole("button").count(), 0);

			await page.getByTestId("compose-body").click();
			await page.keyboard.type(written);
			const leaves = sending(page);
			await page.getByLabel("To:").fill("grace@acme.example");
			await pressSend(page);
			await leaves;
			assert.equal(times(saved.at(-1)?.textBody, written), 1);

			// The script can be had again, by a new page and a new forward.
			answerQuoteScript = async () => true;
			await page.reload();
			await quote(page).waitFor();
			assert.equal(await missing.count(), 0);
			await page.context().close();
		});
	});

	it("picks by touch in phone compose, and Escape closes the list first", async () => {
		const context = await browser.newContext({
			viewport: { width: 390, height: 844 },
			hasTouch: true,
			isMobile: true,
		});
		const page = await context.newPage();
		await page.goto(
			`${origin}${prefix}/iframe.html?id=mail-compose--phone-sheet&viewMode=story`,
		);
		const focused = page.locator(":focus");

		const from = page.getByLabel("From:");
		const work = page.getByRole("option", { name: "alice.tan@acme.example" });
		await from.tap();
		await work.waitFor();
		await page.keyboard.press("Escape");
		await work.waitFor({ state: "hidden" });
		await from.and(focused).waitFor();
		await from.tap();
		await work.tap();
		await from.filter({ hasText: "alice.tan@acme.example" }).waitFor();

		const to = page.getByLabel("To:");
		const ada = page.getByRole("option", { name: "Ada Fennimore" });
		await to.tap();
		await page.keyboard.type("ad");
		await ada.waitFor();
		await page.keyboard.press("Escape");
		await ada.waitFor({ state: "hidden" });
		await to.and(focused).waitFor();
		await page.keyboard.type("a");
		await ada.tap();
		await page
			.getByRole("button", { name: "Remove ada@acme.example" })
			.waitFor();

		await to.and(focused).waitFor();
		await page.keyboard.press("Escape");
		await to.waitFor({ state: "detached" });
		await context.close();
	});

	/**
	 * Android's Back reaches a page as a close request for its newest watcher, and
	 * so does Escape on a desktop. No key handler sees the key here, so only that
	 * request can close anything.
	 */
	const back = async (page: Page) => {
		await page.evaluate(() =>
			window.addEventListener(
				"keydown",
				(event) => event.stopImmediatePropagation(),
				{ capture: true, once: true },
			),
		);
		await page.keyboard.press("Escape");
	};

	const openOnPhone = async (
		id: string,
		viewport = { width: 390, height: 844 },
	) => {
		const context = await browser.newContext({
			...devices["Pixel 7"],
			viewport,
		});
		const page = await context.newPage();
		await page.goto(
			`${origin}${prefix}/iframe.html?id=${id}&viewMode=story&globals=viewport:mobile`,
		);
		return page;
	};

	it("pulls the drawer up from the phone bar, and closes it again", async () => {
		const page = await openOnPhone("layout-phone-bar--drawer-open");
		const drawer = page.getByRole("dialog", { name: "Folders" });
		const gone = () => drawer.waitFor({ state: "detached" });
		await drawer.waitFor();
		await page.getByRole("button", { name: "Close", exact: true }).tap();
		await gone();

		// A quick thumb sends few touch moves, far apart.
		for (const button of ["Folders", "Calendar", "Search", "New message"]) {
			await drag(page, await centre(page, "button", button), -120, {
				moves: 2,
			});
			await drawer.waitFor();
			await page.waitForTimeout(400);
			await drag(page, await centre(page, "heading", "Folders"), 250);
			await gone();
		}

		const folders = await centre(page, "button", "Folders");
		await drag(page, folders, -80, { rest: true });
		await gone();

		await page.getByRole("button", { name: "Folders", exact: true }).tap();
		await drawer.waitFor();
		const { height } = (await drawer.boundingBox()) ?? { height: 0 };
		assert.ok(height > 0 && height <= 844 * 0.65 + 1, `${height}px tall`);

		// A second tap on a row while the drawer slides out does nothing. The slide is
		// slow here, so that the finger finds the row.
		await page.waitForTimeout(400);
		await page.addStyleTag({
			content: "[role=dialog] { transition-duration: 2s !important }",
		});
		await page.evaluate(`window.taps = 0;
			addEventListener("click", (event) => {
				if (event.target.textContent === "Folder 2") window.taps++;
			}, true)`);
		for (const _ of ["first", "second"]) {
			const row = await centre(page, "button", "Folder 2");
			await page.touchscreen.tap(row.x, row.y);
		}
		assert.equal(await page.evaluate("taps"), 1);
		await gone();

		await page.getByRole("button", { name: "Folders", exact: true }).tap();
		await drawer.waitFor();
		await back(page);
		await gone();
		await page.context().close();
	});

	for (const viewport of [
		{ width: 390, height: 844 },
		{ width: 360, height: 800 },
	])
		it(`goes to a folder by touch at ${viewport.width}x${viewport.height}`, async () => {
			const page = await openOnPhone(
				"playground-shipped-mail-shell--phone-folders",
				viewport,
			);
			const drawer = page.getByRole("dialog", { name: "Folders" });
			const gone = () => drawer.waitFor({ state: "detached" });
			const opened = async () => {
				await drawer.waitFor();
				await page.waitForFunction(
					(sheet) =>
						sheet && sheet.getBoundingClientRect().bottom <= innerHeight + 1,
					await drawer.elementHandle(),
				);
			};
			const pullDown = async () => {
				await opened();
				await drag(page, await centre(page, "heading", "Folders"), 250);
				await gone();
			};
			const last = drawer.getByRole("link", { name: "Travel" });
			const first = drawer.getByRole("link", { name: /^Unified inbox/ });

			await last.waitFor();
			await pullDown();
			for (const button of ["Mail", "Calendar", "Search", "New message"]) {
				await drag(page, await centre(page, "button", button), -120, {
					moves: 2,
				});
				await pullDown();
			}

			await page.getByRole("button", { name: "Mail", exact: true }).tap();
			await opened();
			const list = await drawer.boundingBox();
			assert.ok(list && list.height <= viewport.height * 0.65 + 1);
			const low = { x: viewport.width / 2, y: viewport.height - 100 };
			for (let swipe = 0; swipe < 10; swipe++) await drag(page, low, -350);
			await expectInView(last, true);
			await expectInView(first, false);
			await pullDown();
			await page.getByRole("button", { name: "Mail", exact: true }).tap();
			await opened();
			await expectInView(first, true);

			await last.scrollIntoViewIfNeeded();
			await last.tap();
			await gone();
			const place = page.getByRole("heading", { level: 1, name: "Travel" });
			await place.waitFor();

			await page.getByRole("button", { name: "Mail", exact: true }).tap();
			await opened();
			await back(page);
			await gone();
			await place.waitFor();
			await page.context().close();
		});

	for (const viewport of [
		{ width: 390, height: 844 },
		{ width: 360, height: 800 },
	])
		it(`filters a list in a drawer by touch at ${viewport.width}x${viewport.height}`, async () => {
			const page = await openOnPhone(
				"playground-shipped-mail-unified-inbox--phone-filter",
				viewport,
			);
			const drawer = page.getByRole("dialog", { name: "Filter" });
			const opener = page.getByRole("button", { name: /^Filter(, on)?$/ });
			const gone = () => drawer.waitFor({ state: "detached" });
			const top = async () => (await drawer.boundingBox())?.y ?? Number.NaN;
			const opened = async () => {
				await drawer.waitFor();
				await page.waitForFunction(
					(sheet) =>
						// Still, to the pixel.
						sheet && sheet.getBoundingClientRect().bottom <= innerHeight,
					await drawer.elementHandle(),
				);
			};
			const row = page.locator("[data-list-row]", { hasText: "Issue 5:" });
			const rowAt = async () => (await centreOf(row)).y;

			await opened();
			await page.getByRole("button", { name: "Close", exact: true }).tap();
			await gone();
			const unscrolled = await rowAt();
			const thumb = { x: viewport.width / 2, y: 500 };
			const swipe = await fingerOn(page);
			const liftFinger = await swipe(line(thumb, { x: thumb.x, y: 300 }));
			await liftFinger();
			const place = await rowAt();
			assert.ok(unscrolled - place > 150, "the list did not scroll");
			const closings: Record<string, () => Promise<void>> = {
				Close: () =>
					page.getByRole("button", { name: "Close", exact: true }).tap(),
				"a pull down": async () => {
					const from = await centre(page, "heading", "Filter");
					const start = await top();
					const letGo = await (await fingerOn(page))(
						line(from, { x: from.x, y: from.y + 300 }),
					);
					// The first few pixels tell a drag from a tap.
					const lag = 300 - ((await top()) - start);
					assert.ok(lag >= 0 && lag <= 20, `${lag}px behind the finger`);
					await letGo();
				},
				"a tap behind it": () => page.touchscreen.tap(viewport.width / 2, 120),
				Back: () => back(page),
			};
			for (const [name, close] of Object.entries(closings)) {
				await opener.tap();
				await opened();
				await close();
				await gone();
				assert.equal(await rowAt(), place, `${name} moved the list`);
			}

			await opener.tap();
			await opened();
			// A choice moves nothing: the chips stay under the thumb.
			// Their row, because a pressed chip itself dips for a moment.
			const chips = drawer
				.getByRole("button", { name: "Unread" })
				.locator("..");
			const spot = await chips.boundingBox();
			for (const choice of ["Marketing", "Personal", "Unread"]) {
				await drawer.getByRole("button", { name: choice, exact: true }).tap();
				assert.deepEqual(await chips.boundingBox(), spot, choice);
			}
			await back(page);
			await gone();
			const on = page.getByRole("button", { name: /^Filter, on:/ });
			assert.equal(await on.innerText(), "Filter, on:\nPersonal\nUnread");
			await row.waitFor({ state: "detached" });
			const title = await centre(page, "heading", "Unified inbox");
			assert.ok(title.y < (await centreOf(on)).y, "the title moved down");
			for (const button of [
				opener,
				on,
				page.getByRole("button", { name: "Clear filters" }),
			]) {
				const box = await button.boundingBox();
				assert.ok(box && box.width >= 44 && box.height >= 44);
				assert.ok(box.x >= 0 && box.x + box.width <= viewport.width);
			}
			await on.tap();
			await opened();
			await back(page);
			await gone();
			await page.getByRole("button", { name: "Clear filters" }).tap();
			await row.waitFor();
			await on.waitFor({ state: "detached" });
			await page.context().close();
		});

	it("opens the filter as a drawer in every list on a phone, and unfolds it on a wider screen", async () => {
		for (const [story, device] of [
			["unified-inbox", phone],
			["folder", phone],
			["starred", phone],
			["label", phone],
			["folder", { ...phone, viewport: { width: 834, height: 1112 } }],
			["folder", { viewport: { width: 1440, height: 900 } }],
		] as const) {
			const { page, row, close } = await openList(story, "Q3 planning", device);
			const drawer = page.getByRole("dialog", { name: "Filter" });
			const choice = page.getByRole("button", { name: "Has attachment" });
			await row.waitFor();
			if (device === phone) {
				await page.getByRole("button", { name: "Filter", exact: true }).tap();
				await drawer.waitFor();
				await choice.waitFor();
				await back(page);
				await drawer.waitFor({ state: "detached" });
				await page.getByRole("button", { name: "Search", exact: true }).tap();
				await page.getByLabel("Search mail").waitFor();
				await page.getByRole("button", { name: "Filter", exact: true }).tap();
				await drawer.waitFor();
			} else {
				const home = (await row.boundingBox())?.y ?? Number.NaN;
				await page.getByRole("button", { name: "Expand filters" }).click();
				await choice.waitFor();
				assert.equal(await drawer.count(), 0);
				assert.ok(((await row.boundingBox())?.y ?? 0) > home);
			}
			await close();
		}
	});

	it("closes a question on top of a panel by touch, and leaves the panel", async () => {
		const page = await openOnPhone("overlays-side-panel--phone");
		const question = page.getByRole("dialog", {
			name: "Discard your changes?",
		});
		const discard = page.getByRole("button", { name: "Discard", exact: true });
		const gone = () => question.waitFor({ state: "detached" });

		await discard.tap();
		await page.getByRole("button", { name: "Cancel" }).tap();
		await gone();

		await discard.tap();
		await question.waitFor();
		await page.waitForTimeout(400);
		await drag(
			page,
			await centre(page, "heading", "Discard your changes?"),
			150,
		);
		await gone();

		await discard.tap();
		await question.waitFor();
		await back(page);
		await gone();
		await page.getByRole("dialog", { name: "Edit calendar" }).waitFor();
		await page.context().close();
	});

	it("finds a typed city after a click or a tap on the time zone", async () => {
		for (const press of ["click", "tap"] as const) {
			const context = await browser.newContext({ hasTouch: press === "tap" });
			const page = await context.newPage();
			await page.goto(
				`${origin}${prefix}/iframe.html?id=primitives-comboboxes--time-zone-chosen&viewMode=story`,
			);
			const zone = page.getByLabel("Time zone");
			// After a tap the list opens a moment later, and typing waits for it.
			const zones = page.getByRole("option");
			const london = page.getByRole("option", { name: "Europe/London" });

			await zone[press]();
			await zones.first().waitFor();
			await page.keyboard.type("lond");
			await london.waitFor();
			await page.keyboard.press("Tab");
			await london.waitFor({ state: "hidden" });
			assert.equal(await zone.inputValue(), "Europe/Amsterdam");

			await zone[press]();
			await zone[press]();
			await zones.first().waitFor();
			await page.keyboard.type("lond");
			await london[press]();
			await london.waitFor({ state: "hidden" });
			assert.equal(await zone.inputValue(), "Europe/London");
			await context.close();
		}
	});

	it("swipes from mail to mail with a finger on the mail itself", async () => {
		const context = await browser.newContext(phone);
		const page = await context.newPage();
		await page.goto(
			`${origin}${prefix}/iframe.html?id=playground-shipped-mail-unified-inbox--phone-swipes-between-mails&viewMode=story`,
		);
		const hold = await fingerOn(page);
		const drag = async (from: Point, to: Point) =>
			(await hold(line(from, to)))();
		const left = (distance: number) =>
			drag({ x: 340, y: 400 }, { x: 340 - distance, y: 400 });
		const title = (issue: number) => `Issue ${issue}: notes from the field`;
		const opened = async (issue: number, text: string) => {
			await page.getByRole("heading", { name: title(issue) }).waitFor();
			const mail = page.frameLocator('iframe[title="Email content"]');
			await mail.getByText(text).first().waitFor();
			// The mail that a swipe brought in stands in place.
			await page.waitForFunction(
				() =>
					document.querySelector("iframe")?.getBoundingClientRect().left === 0,
			);
		};
		const mailScroll = () =>
			page
				.frameLocator("iframe")
				.locator("body")
				.evaluate(({ scrollLeft, scrollWidth, clientWidth }) => ({
					at: scrollLeft,
					end: scrollWidth - clientWidth,
				}));

		await page.getByText(title(1)).tap();
		await opened(1, "Mail that fits");
		await left(100);
		await opened(1, "Mail that fits");
		await left(250);
		await opened(2, "Long mail");
		await drag({ x: 200, y: 700 }, { x: 230, y: 300 });
		await opened(2, "Long mail");
		await left(250);

		await opened(3, "Wide mail");
		await left(250);
		await opened(3, "Wide mail");
		await left(250);
		await opened(3, "Wide mail");
		const { at, end } = await mailScroll();
		assert.ok(
			end > 0 && at >= end - 1,
			`two drags scrolled the wide mail to ${at} of ${end}`,
		);
		await left(250);
		await opened(4, "Newsletter");

		await page.getByLabel("Back to messages").tap();
		await page.getByText(title(4)).waitFor();
		await context.close();
	});

	/** What the app asks the server to move or delete. */
	const requestsAbout = (page: Page): string[] => {
		const asked: string[] = [];
		page.on("request", (request) => {
			const { pathname } = new URL(request.url());
			if (/\/messages\/(move|delete)$/.test(pathname))
				asked.push(`${pathname} ${request.postDataJSON().messageIds}`);
		});
		return asked;
	};

	const openList = async (
		story: string,
		subject: string,
		device: BrowserContextOptions = phone,
	) => {
		const context = await browser.newContext(device);
		const page = await context.newPage();
		const asked = requestsAbout(page);
		await page.goto(
			`${origin}${prefix}/iframe.html?id=mail-row-swipes-in-a-list--${story}&viewMode=story`,
		);
		const hold = await fingerOn(page);
		const row = page.locator("[data-list-row]", { hasText: subject });
		const left = async () => {
			const box = await row.boundingBox();
			assert.ok(box, `${story} lost its row`);
			return box.x;
		};
		// Answers how far the row was from its place when the finger let go.
		const swipe = async (
			by: number | ((from: Point) => Path),
			...pace: [pressFor?: number, every?: number]
		) => {
			await row.waitFor();
			const box = await row.boundingBox();
			assert.ok(box, `${story} lost its row`);
			const from = { x: 195, y: box.y + box.height / 2 };
			const path =
				typeof by === "number"
					? line(from, { x: from.x + by, y: from.y })
					: by(from);
			const letGo = await hold(path, ...pace);
			const moved = (await left()) - box.x;
			await letGo();
			return { moved, home: box.x };
		};
		/** A swipe that does nothing, once the row is back in its place. */
		const swipeInVain = async (...how: Parameters<typeof swipe>) => {
			const { moved, home } = await swipe(...how);
			await page.waitForFunction(
				([element, x]) => element?.getBoundingClientRect().x === x,
				[await row.elementHandle(), home] as const,
			);
			return moved;
		};
		return {
			page,
			row,
			swipe,
			swipeInVain,
			asked,
			close: () => context.close(),
		};
	};

	it("swipes a row to Trash or Archive in every list, and says nothing about it", async () => {
		const subject = "Q3 planning";
		for (const [story, archives] of [
			["unified-inbox", true],
			["folder", true],
			["starred", false],
			["label", false],
			["search", false],
		] as const) {
			for (const [by, folder] of [
				[-150, "trash"],
				[150, "archive"],
			] as const) {
				const { page, row, swipe, swipeInVain, asked, close } = await openList(
					story,
					subject,
				);
				const moves = folder === "trash" || archives;
				assert.equal(
					(await swipeInVain(by / 2)) * by > 0,
					moves,
					`${story}, a short swipe to ${folder}`,
				);
				if (moves) {
					await swipe(by);
					await row.waitFor({ state: "detached" });
				} else {
					assert.equal(await swipeInVain(by), 0);
					await row.tap();
					await page.getByRole("heading", { name: subject }).waitFor();
				}
				assert.equal(asked.length, moves ? 1 : 0, `${story} to ${folder}`);
				assert.equal(await page.getByLabel("Notifications").count(), 0);
				await close();
			}
		}
	});

	it("scrolls the list when a scroll starts a little sideways", async () => {
		const { page, row, swipe, asked, close } = await openList(
			"unified-inbox",
			"Your order has shipped",
			{ ...phone, viewport: { width: 390, height: 500 } },
		);
		const top = async () => (await row.boundingBox())?.y ?? Number.NaN;
		await row.waitFor();
		for (const dy of [-200, 200]) {
			const before = await top();
			await swipe(
				(from) => (part) =>
					part < 0.2
						? { x: from.x + 30 * part, y: from.y }
						: { x: from.x + 6, y: from.y + (dy * (part - 0.2)) / 0.8 },
			);
			const scrolled = (await top()) - before;
			assert.ok(scrolled / dy > 0.5, `${dy}px scrolled ${scrolled}px`);
		}
		assert.deepEqual(asked, []);
		await row.tap();
		await page
			.getByRole("heading", { name: "Your order has shipped" })
			.waitFor();
		await close();
	});

	it("moves no row with a mouse in a narrow window, and still clicks it", async () => {
		const { page, row, asked, close } = await openList(
			"unified-inbox",
			"Q3 planning",
			{ viewport: { width: 700, height: 844 } },
		);
		await row.waitFor();
		const box = await row.boundingBox();
		assert.ok(box, "the list lost its row");
		const y = box.y + box.height / 2;
		await page.mouse.move(350, y);
		await page.mouse.down();
		await page.mouse.move(200, y, { steps: 10 });
		assert.equal((await row.boundingBox())?.x, box.x);
		await page.mouse.up();
		// Let go on the same row, it is a click, as in a wide window.
		await page.getByRole("heading", { name: "Q3 planning" }).waitFor();
		assert.deepEqual(asked, []);
		await close();
	});

	const underSuggestions = {
		"Make this a filter": {
			query: "invoice fr",
			role: "dialog",
			name: "Organize",
		},
		"Q3 planning": {
			query: "is:unread",
			role: "heading",
			name: "Q3 planning",
		},
	} as const;
	// On a phone the suggestions cover the words of "Make this a filter".
	for (const [words, width, touch] of [
		["Make this a filter", 800, false],
		["Make this a filter", 1024, true],
		["Q3 planning", 800, false],
		["Q3 planning", 390, true],
	] as const)
		it(`takes one ${touch ? "tap" : "click"} on "${words}" at ${width}px while the search suggestions are open`, async () => {
			const { query, role, name } = underSuggestions[words];
			const { page, close } = await openList("folder", words, {
				viewport: { width, height: 1366 },
				hasTouch: touch,
				isMobile: touch,
			});
			await page.getByRole("button", { name: "Search", exact: true }).click();
			await page.getByLabel("Search mail").pressSequentially(query);
			const suggestions = page.getByRole("listbox", {
				name: "Search suggestions",
			});
			await suggestions.waitFor();
			await page.getByText("Searching…").waitFor({ state: "hidden" });

			const at = await centreOf(page.getByText(words, { exact: true }));
			if (touch) await page.touchscreen.tap(at.x, at.y);
			else {
				// The list closes while the button is down, and nothing may move.
				await page.mouse.move(at.x, at.y);
				await page.mouse.down();
				await suggestions.waitFor({ state: "hidden" });
				await page.mouse.up();
			}
			await page.getByRole(role, { name }).waitFor({ timeout: 5000 });
			await close();
		});

	it("moves no row when a thumb scrolls in an arc", async () => {
		const { page, row, swipeInVain, asked, close } = await openList(
			"unified-inbox",
			"Q3 planning",
		);
		for (const [first, last] of [
			[235, 200],
			[240, 205],
		] as const) {
			await swipeInVain(arc(first, last));
			assert.deepEqual(asked, [], `an arc from ${first} degrees`);
		}
		await row.tap();
		await page.getByRole("heading", { name: "Q3 planning" }).waitFor();
		await close();
	});

	it("moves a row, and ticks none, when a swipe starts slowly", async () => {
		const { page, row, swipe, close } = await openList(
			"unified-inbox",
			"Q3 planning",
		);
		// About 1.2 seconds, and still under 36px after half a second.
		await swipe(
			(from) => (part) => ({ x: from.x - 200 * part ** 2, y: from.y }),
			0,
			60,
		);
		await row.waitFor({ state: "detached" });
		await close();
	});

	it("keeps a row in Trash in its place", async () => {
		const { page, row, swipeInVain, asked, close } = await openList(
			"trash",
			"Last month in type systems",
		);
		assert.equal(await swipeInVain(-150), 0);
		assert.equal(await swipeInVain(150), 0);
		assert.deepEqual(asked, []);
		assert.equal(await page.getByRole("dialog").count(), 0);
		await row.waitFor();
		await close();
	});

	it("ticks only the row a finger rests on, and swipes none after that", async () => {
		for (const story of ["unified-inbox", "folder"])
			for (const subject of ["Q3 planning", "Invoice #1042"]) {
				const { page, row, swipeInVain, asked, close } = await openList(
					story,
					subject,
				);
				const ticked = page.locator('[aria-description="Deselect message"]');

				assert.equal(await swipeInVain(0, 700), 0);
				assert.deepEqual(
					await ticked.evaluateAll((rows) =>
						rows.map((one) => one.getAttribute("data-message-id")),
					),
					[await row.getAttribute("data-message-id")],
					`${story}, a long press on ${subject}`,
				);
				assert.equal(await swipeInVain(150), 0);
				assert.deepEqual(asked, []);
				await close();
			}
	});

	it("ticks a row by a tap after Select", async () => {
		for (const story of ["unified-inbox", "folder"]) {
			const { page, row, close } = await openList(story, "Q3 planning");
			await row.waitFor();
			await page.getByRole("button", { name: "Select", exact: true }).tap();
			await row.tap();
			await row.getByRole("button", { name: "Deselect message" }).waitFor();
			await page.getByRole("button", { name: "Cancel selection" }).waitFor();
			await close();
		}
	});

	it("does not swipe a row with the finger that ticked it", async () => {
		const { page, swipeInVain, asked, close } = await openList(
			"unified-inbox",
			"Q3 planning",
		);
		assert.equal(await swipeInVain(-150, 700), 0);
		await page.getByRole("button", { name: "Cancel selection" }).waitFor();
		assert.deepEqual(asked, []);
		await close();
	});

	const openDrafts = async (device: BrowserContextOptions, from = browser) => {
		const context = await from.newContext(device);
		const page = await context.newPage();
		const deleted: string[] = [];
		page.on("request", (request) => {
			if (request.method() === "DELETE") deleted.push(request.url());
		});
		await page.goto(
			`${origin}${prefix}/iframe.html?id=mail-drafts--segmented&viewMode=story`,
		);
		const row = page.getByRole("button", { name: /Q3 planning/ });
		await row.waitFor();
		return { page, row, deleted, close: () => context.close() };
	};

	for (const viewport of [
		{ width: 1194, height: 834 },
		{ width: 834, height: 1112 },
	])
		it(`opens a draft by a tap at the end of its row, at ${viewport.width}px`, async () => {
			const { page, row, deleted, close } = await openDrafts({
				...phone,
				viewport,
			});
			const box = await row.boundingBox();
			assert.ok(box, "Drafts lost its row");
			await page.touchscreen.tap(
				box.x + box.width - 25,
				box.y + box.height / 2,
			);
			await page.getByPlaceholder("Subject").waitFor();
			assert.deepEqual(deleted, []);
			await close();
		});

	it("opens a draft by that tap on a touch screen that claims to hover", async (t) => {
		// Samsung phones do, before Chromium 149. `hasTouch` would undo the claim.
		const samsung = await chromium.launch({
			args: [
				"--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=2,availablePointerTypes=2",
			],
		});
		t.after(() => samsung.close());
		const { page, row, deleted } = await openDrafts(
			{ viewport: phone.viewport },
			samsung,
		);
		assert.ok(
			await page.evaluate(
				() => matchMedia("(hover: hover) and (pointer: coarse)").matches,
			),
		);
		const box = await row.boundingBox();
		assert.ok(box, "Drafts lost its row");
		await drag(
			page,
			{ x: box.x + box.width - 25, y: box.y + box.height / 2 },
			0,
			{ moves: 0 },
		);
		await page.getByPlaceholder("Subject").waitFor();
		assert.deepEqual(deleted, []);
	});

	for (const width of [800, 1440])
		it(`shows a draft's delete button under a mouse, at ${width}px`, async () => {
			const { page, row, deleted, close } = await openDrafts({
				viewport: { width, height: 900 },
			});
			const button = row.getByTitle("Delete draft");
			const opacity = () =>
				button.evaluate((element) => getComputedStyle(element).opacity);
			await page.mouse.move(0, 0);
			assert.equal(await opacity(), "0");
			await row.hover();
			assert.equal(await opacity(), "1");
			await button.click();
			await row.waitFor({ state: "detached" });
			assert.equal(deleted.length, 1);
			await close();
		});

	for (const size of [
		{ width: 390, height: 844 },
		{ width: 360, height: 800 },
	]) {
		/** An email open on a phone, and what the app asked the server to move or delete. */
		const openEmail = async (
			story = "swipes",
			text = "Bring what you have",
		) => {
			const context = await browser.newContext({
				...devices["Pixel 7"],
				viewport: size,
			});
			const page = await context.newPage();
			const asked = requestsAbout(page);
			await page.goto(
				`${origin}${prefix}/iframe.html?id=mail-email-bar--${story}&viewMode=story&globals=viewport:mobile`,
			);
			await page.frameLocator("iframe").getByText(text).waitFor();
			return { page, asked };
		};

		const listIsBack = (page: Page) =>
			page.getByLabel("Back to messages").waitFor({ state: "detached" });

		/** A quick swipe to the next email, and a tap on the bar right after it. */
		const swipeThenTap = async (page: Page, action: string) => {
			const spot = await centre(page, "button", action);
			const mail = await page.locator("iframe").boundingBox();
			assert.ok(mail);
			const finger = await page.context().newCDPSession(page);
			const touch = (type: "touchStart" | "touchMove" | "touchEnd", x = 0) =>
				finger.send("Input.dispatchTouchEvent", {
					type,
					touchPoints:
						type === "touchEnd" ? [] : [{ x, y: mail.y + mail.height / 2 }],
				});
			await touch("touchStart", size.width - 60);
			for (let move = 1; move <= 5; move++) {
				await touch("touchMove", size.width - 60 - move * 40);
				await page.waitForTimeout(12);
			}
			await touch("touchEnd");
			await page.touchscreen.tap(spot.x, spot.y);
		};

		it(`opens a closed email by a tap on its unseen star, at ${size.width}px`, async () => {
			const { page } = await openEmail(
				"conversation",
				"The newest email, line 1.",
			);
			const unseen = '[aria-expanded="false"] [aria-label="Add star"]';
			const closed = await page.locator(unseen).count();
			assert.ok(closed > 0, "no closed email has a star");
			const row = page
				.locator('[aria-expanded="false"]:has([aria-label="Add star"])')
				.last();
			const position = await row.evaluate((element) => {
				const star = element.querySelector('[aria-label="Add star"]');
				if (!star) throw new Error("the row has no star");
				const from = element.getBoundingClientRect();
				const spot = star.getBoundingClientRect();
				return {
					x: spot.x + spot.width / 2 - from.x,
					y: spot.y + spot.height / 2 - from.y,
				};
			});
			// It waits until the email above has its full height and the row is still.
			await row.tap({ position });
			await page.waitForFunction(
				([selector, left]) =>
					document.querySelectorAll(selector).length === left,
				[unseen, closed - 1] as const,
			);
			assert.equal(
				await page.getByRole("button", { name: "Remove star" }).count(),
				0,
			);
			await page.context().close();
		});

		it(`acts on the next email with the first tap after a swipe, at ${size.width}px`, async () => {
			const outcomes: Record<string, (page: Page) => Promise<void>> = {
				Trash: listIsBack,
				Archive: listIsBack,
				Move: async (page) => {
					const drawer = page.getByRole("dialog", { name: /^Move to folder/ });
					await drawer.getByRole("button", { name: "Archive" }).tap();
					await listIsBack(page);
				},
				Reply: async (page) => {
					await page.getByRole("button", { name: /^To: / }).tap();
					await page.getByPlaceholder("Subject").waitFor();
					await page.waitForFunction(
						() =>
							document.querySelector<HTMLInputElement>(
								'input[placeholder="Subject"]',
							)?.value === "Re: Your booklets are ready",
					);
				},
			};
			for (const [action, outcome] of Object.entries(outcomes)) {
				const { page, asked } = await openEmail();
				await swipeThenTap(page, action);
				await outcome(page);
				const expected = {
					Trash: ["/api/messages/delete msg-booklet"],
					Archive: ["/api/messages/move msg-booklet"],
					Move: ["/api/messages/move msg-booklet"],
					Reply: [],
				}[action];
				assert.deepEqual(asked, expected, action);
				await page.context().close();
			}
		});

		it(`archives with that first tap where the button said Archived, at ${size.width}px`, async () => {
			const { page, asked } = await openEmail(
				"swipes-from-the-archive",
				"Hung by the door",
			);
			await swipeThenTap(page, "Archived");
			await listIsBack(page);
			assert.deepEqual(asked, ["/api/messages/move msg-ticket"]);
			await page.context().close();
		});

		it(`pulls the email's drawer up, and Back closes only that, at ${size.width}px`, async () => {
			const { page, asked } = await openEmail();
			const drawer = page.getByRole("dialog", {
				name: "Email from Seed library",
			});
			for (const button of ["Trash", "Archive", "Move", "More", "Reply"]) {
				await drag(page, await centre(page, "button", button), -120, {
					moves: 2,
				});
				await drawer.waitFor();
				await page.waitForTimeout(400);
				await back(page);
				await drawer.waitFor({ state: "detached" });
			}
			await page.getByRole("heading", { name: "Seed swap" }).waitFor();
			assert.deepEqual(asked, []);
			await page.context().close();
		});
	}
});
