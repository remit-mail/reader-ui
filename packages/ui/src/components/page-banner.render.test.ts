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

	it("shows errors before warnings and notes, and the newest of a kind", () => {
		const html = render(
			entry({ id: "1", severity: "warning", title: "A refusal" }),
			entry({ id: "2", title: "An older failure" }),
			entry({ id: "3", title: "A failure" }),
			entry({ id: "4", severity: "warning", title: "A newer refusal" }),
			entry({ id: "5", severity: "info", title: "A note" }),
		);
		assert.match(html, /A failure/);
		assert.doesNotMatch(html, /refusal|older|note/);
	});

	it("interrupts a screen reader for an error and waits for the rest", () => {
		assert.match(render(entry()), /role="alert"/);
		for (const severity of ["warning", "info"] as const)
			assert.match(render(entry({ severity })), /role="status"/);
	});

	it("names what a notice's dismiss closes so it is not just an X", () => {
		const labels: Record<PageBannerSeverity, RegExp> = {
			error: /aria-label="Dismiss"/,
			warning: /aria-label="Dismiss warning"/,
			info: /aria-label="Dismiss information"/,
		};
		for (const [severity, label] of Object.entries(labels))
			assert.match(
				render(entry({ severity: severity as PageBannerSeverity })),
				label,
			);
	});
});
