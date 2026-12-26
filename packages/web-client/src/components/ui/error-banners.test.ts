import assert from "node:assert";
import { describe, test } from "node:test";
import type { PageBannerEntry } from "@remit/ui";
import {
	appendBanner,
	buildEntry,
	buildMutationErrorBanner,
	dismissBanner,
	formatErrorDetail,
	isMessageNotFoundError,
	type PushErrorInput,
	solveBanners,
} from "./error-banners.js";

const make = (
	overrides: Partial<PageBannerEntry> & { id: string },
): PageBannerEntry => ({
	severity: "error",
	title: "default",
	detail: undefined,
	...overrides,
});

describe("appendBanner", () => {
	test("adds an entry at the end of the stack", () => {
		const a = make({ id: "1", title: "first" });
		const b = make({ id: "2", title: "second" });
		const got = appendBanner([a], b);
		assert.deepStrictEqual(
			got.map((e) => e.id),
			["1", "2"],
		);
	});

	test("dedupes entries with the same severity, title and detail", () => {
		const a = make({
			id: "1",
			title: "Couldn't mark as read",
			detail: "Network error",
		});
		const b = make({
			id: "2",
			title: "Couldn't mark as read",
			detail: "Network error",
		});
		const got = appendBanner([a], b);
		assert.equal(got.length, 1);
		assert.equal(got[0]?.id, "2");
	});

	test("keeps differing detail as separate banners", () => {
		const a = make({
			id: "1",
			title: "Couldn't mark as read",
			detail: "Network error",
		});
		const b = make({
			id: "2",
			title: "Couldn't mark as read",
			detail: "Server error",
		});
		const got = appendBanner([a], b);
		assert.equal(got.length, 2);
	});
});

describe("dismissBanner", () => {
	test("removes the matching entry and leaves the rest in order", () => {
		const stack = [make({ id: "1" }), make({ id: "2" }), make({ id: "3" })];
		const got = dismissBanner(stack, "2");
		assert.deepStrictEqual(
			got.map((e) => e.id),
			["1", "3"],
		);
	});

	test("returns the same shape when the id is unknown", () => {
		const stack = [make({ id: "1" })];
		const got = dismissBanner(stack, "nope");
		assert.equal(got.length, 1);
	});
});

describe("formatErrorDetail", () => {
	test("returns the message of an Error", () => {
		assert.equal(formatErrorDetail(new Error("boom")), "boom");
	});

	test("returns a non-empty string as-is", () => {
		assert.equal(formatErrorDetail("nope"), "nope");
	});

	test("returns undefined for empty strings", () => {
		assert.equal(formatErrorDetail(""), undefined);
	});

	test("reads object .message", () => {
		assert.equal(formatErrorDetail({ message: "shape" }), "shape");
	});

	test("returns undefined for null/undefined", () => {
		assert.equal(formatErrorDetail(null), undefined);
		assert.equal(formatErrorDetail(undefined), undefined);
	});

	test("returns undefined when nothing matches", () => {
		assert.equal(formatErrorDetail(42), undefined);
		assert.equal(formatErrorDetail({}), undefined);
	});
});

describe("isMessageNotFoundError (#212)", () => {
	// Regression: clicking a stale inbox row used to hit `describeMessage`
	// and surface the raw "Message not found: <id>" string. The frontend now
	// detects that error shape and shows a "deleted" empty state.

	test("matches the backend's NotFoundError JSON body", () => {
		assert.equal(
			isMessageNotFoundError({
				message: "Message not found: alice-msg-aaaaaaa",
			}),
			true,
		);
	});

	test("matches an Error instance with the same message", () => {
		assert.equal(
			isMessageNotFoundError(new Error("Message not found: bob-msg-aaaaaaa")),
			true,
		);
	});

	test("does not match unrelated errors", () => {
		assert.equal(
			isMessageNotFoundError({ message: "Mailbox not found: x" }),
			false,
		);
		assert.equal(isMessageNotFoundError(new Error("boom")), false);
		assert.equal(isMessageNotFoundError(null), false);
		assert.equal(isMessageNotFoundError(undefined), false);
		assert.equal(isMessageNotFoundError({}), false);
	});
});

describe("buildMutationErrorBanner — previously-silent mutations now surface", () => {
	test("uses the server error message when present (real detail, not a dot)", () => {
		const banner = buildMutationErrorBanner(
			"Couldn't save signature",
			"The signature wasn't saved.",
			new Error("Address already in use"),
		);
		assert.equal(banner.title, "Couldn't save signature");
		assert.equal(banner.detail, "Address already in use");
	});

	test("falls back to a human message when the error carries none", () => {
		const banner = buildMutationErrorBanner(
			"Couldn't discard draft",
			"The draft wasn't deleted.",
			{},
		);
		assert.equal(banner.detail, "The draft wasn't deleted.");
	});

	test("reads .message off a plain object error body", () => {
		const banner = buildMutationErrorBanner(
			"Couldn't resend message",
			"The message wasn't sent.",
			{ message: "SMTP relay refused" },
		);
		assert.equal(banner.detail, "SMTP relay refused");
	});
});

describe("solveBanners", () => {
	const build = (input: PushErrorInput, id: string) =>
		buildEntry(input, id, undefined);
	const failed = (ids: readonly string[]): PushErrorInput => ({
		title: `${ids.length} failed`,
		unsolved: { wanted: "filed", ids, forRest: failed },
	});
	const titles = (
		input: PushErrorInput,
		wanted: "filed" | "read",
		id: string,
	) =>
		solveBanners([build(input, "1")], wanted, [id], build).map(
			(entry) => `${entry.id}: ${entry.title}`,
		);

	test("drops what is done, and tells of the rest", () => {
		assert.deepEqual(titles(failed(["a"]), "filed", "a"), []);
		assert.deepEqual(titles(failed(["a", "b"]), "filed", "a"), ["1: 1 failed"]);
	});

	test("leaves what is about other mail or another wish", () => {
		assert.deepEqual(titles(failed(["a"]), "filed", "b"), ["1: 1 failed"]);
		assert.deepEqual(titles(failed(["a"]), "read", "a"), ["1: 1 failed"]);
		assert.deepEqual(titles({ title: "Other" }, "filed", "a"), ["1: Other"]);
	});

	test("without words for the rest it stays until all is done", () => {
		const input: PushErrorInput = {
			title: "Stopped",
			unsolved: { wanted: "filed", ids: ["a", "b"] },
		};
		const half = solveBanners([build(input, "1")], "filed", ["a"], build);
		assert.equal(half.length, 1);
		assert.deepEqual(solveBanners(half, "filed", ["b"], build), []);
	});
});
