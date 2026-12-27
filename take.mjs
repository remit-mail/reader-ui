import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const root = "http://127.0.0.1:6007";
const stories = ["being-made", "ready", "ready-with-missing-mails", "failed"];
const screens = [
	{ screen: "phone", width: 390, height: 844, scale: 2 },
	{ screen: "narrow", width: 360, height: 640, scale: 1 },
	{ screen: "wide", width: 1440, height: 900, scale: 1 },
	{ screen: "dark", width: 1440, height: 900, scale: 1, theme: "dark" },
];

await mkdir("out", { recursive: true });
const browser = await chromium.launch();
for (const { screen, width, height, scale, theme = "light" } of screens) {
	const context = await browser.newContext({
		viewport: { width, height },
		deviceScaleFactor: scale,
		reducedMotion: "reduce",
		locale: "en-GB",
	});
	for (const story of stories) {
		const page = await context.newPage();
		page.on("pageerror", (error) => console.log(story, screen, error.message));
		await page.goto(
			`${root}/iframe.html?id=playground-proposed-copy-of-all-mail--${story}&viewMode=story&globals=theme:${theme}`,
		);
		await page.getByRole("dialog").waitFor();
		await page.getByText("Danger zone").waitFor({ state: "attached" });
		await page.waitForTimeout(1000);
		const measured = await page.evaluate(() => {
			const panel = document.querySelector("[role=dialog] aside");
			const box = (e) => {
				const { x, y, width, height } = e.getBoundingClientRect();
				return [x, y, width, height].map(Math.round).join(" ");
			};
			return {
				scrolls: `${panel.scrollHeight}/${panel.clientHeight}`,
				tooWide: panel.scrollWidth > panel.clientWidth,
				alert: box(panel.querySelector("[data-slot=alert]")),
				controls: [...panel.querySelectorAll("a, button")].map(
					(e) => `${e.textContent.trim() || e.ariaLabel}: ${box(e)}`,
				),
			};
		});
		console.log(screen, story, JSON.stringify(measured));
		await page.screenshot({ path: `out/${story}-${screen}.png` });
		await page.close();
	}
	await context.close();
}
await browser.close();
