import assert from "node:assert/strict";
import { it } from "node:test";
import { createElement } from "react";
import { createDomHarness } from "../../test-support/dom";
import { useErrorBanners } from "./error-banner-context";
import type { PushErrorInput } from "./error-banners";

it("shows errors one at a time, the same one once, and each with its retry", (t) => {
	const dom = createDomHarness({ viewportWidth: 390 });
	t.after(() => dom.close());
	const retried: string[] = [];
	const errors: PushErrorInput[] = ["1", "2", "3", "1", "4", "5", "6", "7"].map(
		(name) => ({
			title: `Error ${name}`,
			onRetry: () => retried.push(name),
		}),
	);
	const Raise = () => {
		const { pushError } = useErrorBanners();
		return createElement(
			"button",
			{ type: "button", onClick: () => errors.forEach(pushError) },
			"Raise",
		);
	};
	dom.renderApp(createElement(Raise));
	dom.click(dom.byText("button", "Raise"));

	const shown: string[] = [];
	while (dom.query('[role="alert"]')) {
		const titles = dom.text().match(/Error \d/g) ?? [];
		assert.equal(titles.length, 1, "two notices on the screen");
		shown.push(...titles);
		dom.click(dom.byText("button", "Try again"));
	}
	const newestFirst = ["7", "6", "5", "4", "1", "3", "2"];
	assert.deepEqual(
		shown,
		newestFirst.map((name) => `Error ${name}`),
	);
	assert.deepEqual(retried, newestFirst);
});
