import assert from "node:assert/strict";
import { test } from "node:test";

const entry = "/assets/index-one.js";
document.head.innerHTML = `<script type="module" src="${entry}"></script>`;
let loads = 0;
/** What a page that runs `entry` calls itself after it read this `config.js`. */
const pageOf = async (build?: { entry: string; release?: string }) => {
	globalThis.__REMIT_CONFIG__ = build && {
		build: { commit: "abc", time: "2026-12-23T00:00:00.000Z", ...build },
	};
	return import(`./app-info.ts?${++loads}`);
};
const buildOf = async (build?: { entry: string }) => {
	const { APP_SHA, APP_BUILD_TIME } = await pageOf(build);
	return `${APP_SHA} ${APP_BUILD_TIME}`;
};

test("a page takes its build from the config.js of its own scripts only", async () => {
	assert.equal(await buildOf({ entry }), "abc 2026-12-23T00:00:00.000Z");
	assert.equal(await buildOf({ entry: "/assets/index-two.js" }), "dev unknown");
	assert.equal(await buildOf(), "dev unknown");
});

test("a release has a page, and a build without one links nowhere", async () => {
	const released = await pageOf({ entry, release: "v0.59.0" });
	assert.equal(released.APP_RELEASE, "v0.59.0");
	assert.equal(
		released.RELEASE_URL,
		"https://github.com/remit-mail/reader/releases/tag/v0.59.0",
	);
	assert.equal((await pageOf({ entry })).RELEASE_URL, undefined);
});
