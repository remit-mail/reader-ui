/**
 * The Design System Storybook as Pages serves it, and what needs a real finger
 * there: a story's play function dispatches events straight at an element, so
 * it cannot tell that a drawer follows a drag.
 */
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { type Browser, chromium } from "playwright";
import {
	back,
	buildStorybook,
	centre,
	drag,
	expectStory,
	mainPrefix,
	openOnPhone,
	publishedStories,
	pullRequestPrefix,
	servePublished,
} from "./published-storybook.ts";

const output = join(import.meta.dirname, "../storybook-static");
const prefix = pullRequestPrefix("design-system");

describe("the published Design System Storybook", () => {
	let server: Server;
	let browser: Browser;
	let origin: string;

	before(async () => {
		await buildStorybook("design-system");
		server = await servePublished("design-system", output);
		origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
		// Android calls a touch a scroll after 8px, and desktop Chromium after 15px.
		browser = await chromium.launch({ args: ["--touch-slop-distance=8"] });
	});

	after(async () => {
		await browser?.close();
		await new Promise((settle) => server?.close(settle) ?? settle(undefined));
	});

	for (const at of [mainPrefix("design-system"), prefix])
		it(`renders its stories under ${at}`, async () => {
			const [first] = await publishedStories(output);
			const page = await browser.newPage();
			await expectStory(page, `${origin}${at}`, first.id);
			await page.close();
		});

	it("pulls the drawer up from the phone bar, and closes it again", async () => {
		const page = await openOnPhone(
			browser,
			`${origin}${prefix}`,
			"layout-phone-bar--drawer-open",
		);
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

	it("closes a question on top of a panel by touch, and leaves the panel", async () => {
		const page = await openOnPhone(
			browser,
			`${origin}${prefix}`,
			"overlays-side-panel--phone",
		);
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
});
