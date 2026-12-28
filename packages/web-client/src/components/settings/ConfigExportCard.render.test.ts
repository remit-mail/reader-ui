import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import React, { createElement } from "react";
import { renderToString } from "react-dom/server";
import { ConfigExportCard } from "./ConfigExportCard";

// See MessageToolbar.render.test.ts: the SSR test loader transpiles @remit/ui
// `.tsx` with the classic JSX runtime, which needs a global `React`.
(globalThis as { React?: typeof React }).React = React;

afterEach(() => {
	globalThis.__REMIT_CONFIG__ = undefined;
});

const failed = (updateMode: string): string => {
	globalThis.__REMIT_CONFIG__ = { updateMode };
	return renderToString(
		createElement(ConfigExportCard, {
			fileName: "reader-config.json",
			state: "failed",
		}) as never,
	);
};

describe("ConfigExportCard", () => {
	it("gives the command to somebody who runs the server", () => {
		assert.equal(failed("self").match(/remit config save/g)?.length, 2);
	});

	it("mentions no command on a host that updates itself", () => {
		const html = failed("managed");
		assert.match(html, /Nothing was downloaded\. Try again/);
		assert.doesNotMatch(html, /remit config|On the host/);
	});
});
