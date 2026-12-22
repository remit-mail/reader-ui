import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { FailureAlert, type FailureAlertProps } from "./failure-alert";

const render = (props: FailureAlertProps): string =>
	renderToString(createElement(FailureAlert, props));

describe("FailureAlert", () => {
	it("announces itself as an alert and shows the caught message", () => {
		const html = render({
			title: "Couldn't load folders",
			error: new Error("mailbox unreachable"),
		});
		assert.match(html, /role="alert"/);
		assert.match(html, /Couldn&#x27;t load folders/);
		assert.match(html, /mailbox unreachable/);
	});

	it("shows only the ways out the caller gives it", () => {
		const bare = render({ title: "x" });
		assert.doesNotMatch(bare, /<button|<a /);
		const full = render({
			title: "x",
			onRetry: () => undefined,
			onDismiss: () => undefined,
			reportHref: "https://example.test/new",
		});
		assert.match(full, />Retry</);
		assert.match(full, /aria-label="Dismiss"/);
		assert.match(full, /href="https:\/\/example\.test\/new"/);
	});
});
