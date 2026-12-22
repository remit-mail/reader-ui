import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import {
	PageBanner,
	type PageBannerEntry,
	type PageBannerSeverity,
} from "./page-banner";

const entry = (overrides: Partial<PageBannerEntry> = {}): PageBannerEntry => ({
	id: "a",
	severity: "error",
	title: "Couldn't move message",
	createdAt: 0,
	...overrides,
});

const render = (...entries: PageBannerEntry[]): string =>
	renderToString(
		createElement(PageBanner, { entries, onDismiss: () => undefined }),
	);

describe("PageBanner", () => {
	it("renders nothing at all when there is nothing to say", () => {
		assert.equal(render(), "");
	});

	it("interrupts a screen reader for an error and waits for the rest", () => {
		assert.match(render(entry()), /role="alert"/);
		for (const severity of ["warning", "info"] as const)
			assert.match(render(entry({ severity })), /role="status"/);
	});

	it("names the severity in the dismiss label so it is not just an X", () => {
		const labels: Record<PageBannerSeverity, RegExp> = {
			error: /aria-label="Dismiss error"/,
			warning: /aria-label="Dismiss warning"/,
			info: /aria-label="Dismiss information"/,
		};
		for (const [severity, label] of Object.entries(labels))
			assert.match(
				render(entry({ severity: severity as PageBannerSeverity })),
				label,
			);
	});

	it("shows the newest of several and counts the ones behind it", () => {
		const html = render(
			entry({ id: "a", title: "Older" }),
			entry({ id: "b", title: "Newer" }),
		).replaceAll("<!-- -->", "");
		assert.match(html, /Newer/);
		assert.doesNotMatch(html, /Older/);
		assert.match(html, /1 more after this one/);
	});
});
