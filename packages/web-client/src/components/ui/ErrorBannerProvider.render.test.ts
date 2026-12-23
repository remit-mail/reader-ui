import assert from "node:assert/strict";
import { it } from "node:test";
import { createElement } from "react";
import { createDomHarness } from "../../test-support/dom";
import { useErrorBanners } from "./error-banner-context";
import type { PushErrorInput } from "./error-banners";

it("shows errors one at a time, the same failure once, and each with its retry", (t) => {
	const dom = createDomHarness({ viewportWidth: 390 });
	t.after(() => dom.close());
	const retried: string[] = [];
	// Error 3 is about two emails with the same subject, and error 1 comes twice.
	const errors: PushErrorInput[] = [
		["1", "a"],
		["2", "a"],
		["3", "a"],
		["3", "b"],
		["1", "a"],
		["4", "a"],
		["5", "a"],
	].map(([name, target]) => ({
		title: `Error ${name}`,
		target,
		onRetry: () => retried.push(`${name}${target}`),
	}));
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
	assert.deepEqual(
		shown,
		["5", "4", "1", "3", "3", "2"].map((name) => `Error ${name}`),
	);
	assert.deepEqual(retried, ["5a", "4a", "1a", "3b", "3a", "2a"]);
});
