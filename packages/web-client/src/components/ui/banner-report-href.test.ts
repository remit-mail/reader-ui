import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ApiError } from "../../lib/api";
import { bannerReportHref } from "./error-banner-context";

const issueBody = (href: string): string =>
	new URL(href).searchParams.get("body") ?? "";

const issueTitle = (href: string): string =>
	new URL(href).searchParams.get("title") ?? "";

describe("bannerReportHref — no failure banner is a dead end", () => {
	it("offers a prefilled report on a failure the user cannot act on", () => {
		// The spam report that failed on test.remit.email offered nothing but
		// Dismiss: no reason, no fix, no way to report it.
		const href = bannerReportHref({
			title: "Couldn't report this message as spam",
			detail: "This message could not be processed.",
			error: new ApiError("This message could not be processed.", 422),
		});

		assert.ok(href);
		assert.ok(
			href.startsWith("https://github.com/remit-mail/reader/issues/new?"),
		);
		assert.match(issueTitle(href), /Couldn't report this message as spam/);
		assert.match(issueBody(href), /Couldn't report this message as spam/);
	});

	it("carries the stack of the error that caused the banner", () => {
		const error = new Error("Connection reset by peer");
		const href = bannerReportHref({
			title: "Couldn't move this message",
			error,
		});

		assert.ok(href);
		assert.match(issueBody(href), /Stacktrace/);
	});

	it("reports the public wording of a detail that names mail", () => {
		const href = bannerReportHref({
			title: "Couldn't check this message again",
			detail: "Tax return 2026: the check timed out.",
			reportDetail: "The check timed out.",
		});

		assert.ok(href);
		assert.match(issueBody(href), /The check timed out/);
		assert.doesNotMatch(issueBody(href), /Tax return/);
	});

	it("leaves the way out to the call site that chose one", () => {
		const href = bannerReportHref({
			title: "Spellcheck stopped",
			action: {
				kind: "link",
				label: "Report this",
				href: "https://example.invalid/report",
			},
		});

		assert.equal(href, undefined);
	});

	it("offers none on a warning or a statement of fact", () => {
		assert.equal(
			bannerReportHref({ severity: "warning", title: "Draft saved locally" }),
			undefined,
		);
		assert.equal(
			bannerReportHref({ severity: "info", title: "Sync finished" }),
			undefined,
		);
	});
});
