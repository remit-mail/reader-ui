import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { createElement } from "react";
import "../test-support/dom";
import { createAppRoot } from "./app-root";

// `act` throws what the root reports, so this renders as a browser does.
(
	globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = false;

test("an error no boundary caught shows the error page with a way to the inbox", async (t) => {
	t.mock.method(console, "error", () => {});
	const element = document.createElement("div");
	const root = createAppRoot(element);
	t.after(() => root.unmount());
	const Crash = () => {
		throw undefined;
	};

	root.render(createElement(Crash));
	await wait(50);

	assert.match(element.textContent ?? "", /Something broke/);
	assert.ok(element.querySelector('a[href="/mail"]'), "no way to the inbox");
});
