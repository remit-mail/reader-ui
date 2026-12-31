/**
 * A published Storybook, exercised where it is actually published: under a path
 * prefix. GitHub Pages serves main's build from `/reader-ui/<storybook>/` and
 * its pull request previews from deeper still, and a URL the preview writes
 * from the document root resolves off that prefix and 404s.
 *
 * The story suites serve Storybook at the root, so they agree with a
 * root-absolute URL and cannot see this. Hence a second lane that builds the
 * static output the deploy builds and serves it behind both prefixes.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { type Browser, devices, type Locator, type Page } from "playwright";

type Storybook = "design-system" | "designs";

const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));

export const mainPrefix = (storybook: Storybook): string =>
	`/reader-ui/${storybook}`;

export const pullRequestPrefix = (storybook: Storybook): string =>
	`/reader-ui/pr/1234/0123456789abcdef/${storybook}`;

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

export const buildStorybook = (storybook: Storybook): Promise<void> =>
	new Promise((settle, fail) => {
		const build = spawn("npm", ["run", `build-storybook:${storybook}`], {
			cwd: repoRoot,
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
 * Pages, near enough: the build in `output` under both prefixes, and nothing
 * outside them. `answers` holds a request, or refuses it with false.
 */
export const servePublished = (
	storybook: Storybook,
	output: string,
	answers = async (_path: string): Promise<boolean> => true,
): Promise<Server> => {
	const prefixes = [mainPrefix(storybook), pullRequestPrefix(storybook)];
	const server = createServer(async (request, response) => {
		const path = new URL(request.url ?? "/", "http://127.0.0.1").pathname;
		if (!(await answers(path))) {
			response.writeHead(503).end("not now");
			return;
		}
		const prefix = prefixes.find((at) => path.startsWith(`${at}/`));
		if (prefix === undefined) {
			response.writeHead(404).end("outside the deploy prefix");
			return;
		}

		const within = path.slice(prefix.length);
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

export const publishedStories = async (output: string) => {
	const index = JSON.parse(
		await readFile(resolve(output, "index.json"), "utf8"),
	) as StoryIndex;
	const stories = Object.values(index.entries).filter(
		(entry) => entry.type === "story",
	);
	assert.ok(stories[0], "the built index holds no stories");
	return stories;
};

/** Opens a story and fails when it, or a file it asks for, is not there. */
export const expectStory = async (
	page: Page,
	root: string,
	id: string,
): Promise<void> => {
	const missed: string[] = [];
	page.on("response", (response) => {
		if (response.status() >= 400)
			missed.push(`${response.status()} ${response.url()}`);
	});

	await page.goto(`${root}/iframe.html?id=${id}&viewMode=story`);
	await page.waitForFunction(
		() =>
			document.body.classList.contains("sb-show-errordisplay") ||
			(document.querySelector("#storybook-root")?.childElementCount ?? 0) > 0,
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
		`${id} failed to render under ${root}\n${failure}\nrequests that missed:\n${missed.join("\n")}`,
	);
	assert.deepEqual(missed, [], `${id} asked for files that are not there`);
};

/**
 * A finger, through the browser's own input: Base UI follows touch events. They
 * carry their own clock, so a slow machine doesn't turn a flick into a slow
 * drag. `rest` lifts the finger only after it has stopped, so the distance alone
 * decides.
 */
export const drag = async (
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

export const centreOf = async (element: Locator) => {
	const box = await element.boundingBox();
	assert.ok(box, `no ${element} on the page`);
	return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

export const centre = (page: Page, role: "button" | "heading", name: string) =>
	centreOf(page.getByRole(role, { name, exact: true }));

/**
 * Android's Back reaches a page as a close request for its newest watcher, and
 * so does Escape on a desktop. No key handler sees the key here, so only that
 * request can close anything.
 */
export const back = async (page: Page) => {
	await page.evaluate(() =>
		window.addEventListener(
			"keydown",
			(event) => event.stopImmediatePropagation(),
			{ capture: true, once: true },
		),
	);
	await page.keyboard.press("Escape");
};

export const openOnPhone = async (
	browser: Browser,
	root: string,
	id: string,
	viewport = { width: 390, height: 844 },
): Promise<Page> => {
	const context = await browser.newContext({ ...devices["Pixel 7"], viewport });
	const page = await context.newPage();
	await page.goto(
		`${root}/iframe.html?id=${id}&viewMode=story&globals=viewport:mobile`,
	);
	return page;
};
