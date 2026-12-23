import assert from "node:assert/strict";
import { test } from "node:test";

const entry = "/assets/index-one.js";
document.head.innerHTML = `<script type="module" src="${entry}"></script>`;
let loads = 0;
/** What a page that runs `entry` calls itself after it read this `config.js`. */
const pageOf = async (build?: { entry: string }) => {
	globalThis.__REMIT_CONFIG__ = build && {
		build: { commit: "abc", time: "2026-12-23T00:00:00.000Z", ...build },
	};
	const { APP_SHA, APP_BUILD_TIME } = await import(`./app-info.ts?${++loads}`);
	return `${APP_SHA} ${APP_BUILD_TIME}`;
};

test("a page takes its build from the config.js of its own scripts only", async () => {
	assert.equal(await pageOf({ entry }), "abc 2026-12-23T00:00:00.000Z");
	assert.equal(await pageOf({ entry: "/assets/index-two.js" }), "dev unknown");
	assert.equal(await pageOf(), "dev unknown");
});
