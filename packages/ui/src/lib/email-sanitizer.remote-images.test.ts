/**
 * Every way an email can name a remote image, and what blocking does to each
 * (#352).
 *
 * `src` on an `<img>` is the obvious one and was the only one the hook rewrote.
 * Three more fetch without a click and none of them are forbidden by config:
 * `srcset` on an `<img>` wins over `src` on any 2x screen, a `<source srcset>`
 * inside a `<picture>` outranks the `<img>` it wraps in every modern browser,
 * and `<video poster>` loads before playback. A blocked or untrusted sender's
 * tracker fires through any of them, so blocking has to close all four.
 *
 * Mounted against jsdom because DOMPurify needs a real DOM.
 */

import "@remit/test-dom";
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { createEmailSanitizer } from "./email-sanitizer.js";

const TRACKER = "https://tracker.example/pixel.png";
const TRACKER_2X = "https://tracker.example/pixel@2x.png";
const POSTER = "https://tracker.example/poster.jpg";

const sanitize = (html: string, allowExternalImages: boolean): string =>
	createEmailSanitizer({ allowExternalImages })(html).html;

// A tracker URL in the output is a fetch the browser will make.
const remoteUrls = (html: string): string[] =>
	[...html.matchAll(/https:\/\/\S+/g)]
		.map((match) => match[0])
		.filter((url) => url.includes("tracker.example"));

describe("blocking closes every remote-image vector (#352)", () => {
	test("drops srcset on an img, keeping the placeholder swap", () => {
		const html = sanitize(
			`<img src="${TRACKER}" srcset="${TRACKER_2X} 2x" alt="x" />`,
			false,
		);
		assert.doesNotMatch(html, /srcset/);
		assert.match(html, /src="data:image\/svg\+xml/);
		assert.deepEqual(remoteUrls(html), []);
	});

	test("drops srcset on an img whose src is a harmless data URI", () => {
		const html = sanitize(
			`<img src="data:image/gif;base64,R0lGOD" srcset="${TRACKER_2X} 2x" />`,
			false,
		);
		assert.doesNotMatch(html, /srcset/);
		assert.deepEqual(remoteUrls(html), []);
	});

	test("neuters a picture's source, which would otherwise beat the placeholder img", () => {
		const html = sanitize(
			`<picture><source srcset="${TRACKER_2X}" type="image/png" /><img src="${TRACKER}" /></picture>`,
			false,
		);
		assert.doesNotMatch(html, /srcset/);
		assert.deepEqual(remoteUrls(html), []);
	});

	test("neuters a bare source src", () => {
		const html = sanitize(
			`<video><source src="${TRACKER}" type="video/mp4" /></video>`,
			false,
		);
		assert.deepEqual(remoteUrls(html), []);
	});

	test("drops a video poster, which loads before any playback", () => {
		const html = sanitize(`<video poster="${POSTER}"></video>`, false);
		assert.doesNotMatch(html, /poster/);
		assert.deepEqual(remoteUrls(html), []);
	});
});

describe("loading images restores every vector (#352)", () => {
	test("keeps srcset on an img", () => {
		const html = sanitize(
			`<img src="${TRACKER}" srcset="${TRACKER_2X} 2x" alt="x" />`,
			true,
		);
		assert.match(html, /srcset="[^"]*pixel@2x\.png/);
		assert.match(html, /src="https:\/\/tracker\.example\/pixel\.png"/);
	});

	test("keeps a picture's source srcset", () => {
		const html = sanitize(
			`<picture><source srcset="${TRACKER_2X}" type="image/png" /><img src="${TRACKER}" /></picture>`,
			true,
		);
		assert.match(html, /srcset="[^"]*pixel@2x\.png/);
	});

	test("keeps a source src", () => {
		const html = sanitize(
			`<video><source src="${TRACKER}" type="video/mp4" /></video>`,
			true,
		);
		assert.match(html, /src="https:\/\/tracker\.example\/pixel\.png"/);
	});

	test("keeps a video poster", () => {
		const html = sanitize(`<video poster="${POSTER}"></video>`, true);
		assert.match(html, /poster="https:\/\/tracker\.example\/poster\.jpg"/);
	});
});

describe("permitted external image resolver", () => {
	const markup = `<img src="${TRACKER}" srcset="${TRACKER} 1x, ${TRACKER_2X} 2x"><picture><source srcset="${TRACKER_2X} 600w"></picture><video poster="${POSTER}"></video><svg><image href="${TRACKER}" /></svg><table background="${TRACKER}"><tr><td>Image</td></tr></table><img src="data:image/png;base64,abcd" style="background:url('${TRACKER}')"><div style="background:url('${TRACKER}')"></div><style>.x {background:url('${TRACKER}')}</style>`;
	test("blocked sources never call the resolver, and CSS remains scrubbed", () => {
		let calls = 0;
		const html = createEmailSanitizer({
			allowExternalImages: false,
			resolveExternalImage: () => {
				calls++;
				return undefined;
			},
		})(markup).html;
		assert.equal(calls, 0);
		assert.doesNotMatch(html, /url\(/);
		assert.deepEqual(remoteUrls(html), []);
	});
	test("a proxy changes neither what blocking removes nor what it counts", () => {
		for (const [html, count] of [
			[markup, 3],
			[`<img src="data:image/gif;base64,R0lGOD" srcset="${TRACKER_2X} 2x">`, 1],
			['<p>Text</p><img src="cid:logo">', 0],
		] as const) {
			const direct = createEmailSanitizer()(html);
			assert.equal(direct.blockedExternalImageCount, count);
			assert.deepEqual(remoteUrls(direct.html), []);
			assert.deepEqual(
				createEmailSanitizer({ resolveExternalImage: () => undefined })(html),
				direct,
			);
		}
	});
	test("CSS images can be loaded only through a proxy", () => {
		const css = `<style>.x {background:url('${TRACKER}')}</style><div style="background:url('${TRACKER_2X}')"></div>`;
		const loadable = (html: string, proxy = false) =>
			createEmailSanitizer({
				resolveExternalImage: proxy ? () => undefined : undefined,
			})(html).canLoadBlockedImages;
		assert.equal(loadable(css), false);
		assert.equal(loadable(css, true), true);
		assert.equal(loadable(`${css}<img src="${TRACKER}">`), true);
	});
	test("rewrites src, sanitized srcset and posters, preserving local sources", () => {
		const calls: string[] = [];
		const html = createEmailSanitizer({
			allowExternalImages: true,
			resolveExternalImage: (url) => {
				calls.push(url);
				return "blob:https://mail.example/image";
			},
		})(markup).html;
		assert.deepEqual(new Set(calls), new Set([TRACKER, TRACKER_2X, POSTER]));
		assert.deepEqual(remoteUrls(html), []);
		assert.match(html, /srcset="blob:[^"]* 1x, blob:[^"]* 2x"/);
		assert.match(html, /data:image\/png;base64,abcd/);
		assert.match(html, /url\(&quot;blob:|url\("blob:/);
	});
	test("pending remote bytes never leave a direct image URL in the output", () => {
		const html = createEmailSanitizer({
			allowExternalImages: true,
			resolveExternalImage: () => undefined,
		})(markup).html;
		assert.deepEqual(remoteUrls(html), []);
	});
	test("image-set strings, comments and escaped CSS cannot bypass the gate, with or without a proxy", () => {
		for (const allowExternalImages of [false, true]) {
			for (const proxy of [false, true]) {
				const calls: string[] = [];
				const html = createEmailSanitizer({
					allowExternalImages,
					resolveExternalImage: proxy
						? (url) => {
								calls.push(url);
								return "blob:https://mail.example/image";
							}
						: undefined,
				})(
					`<div style='background:image-set(/**/"${TRACKER}" 1x)'></div><img src="data:image/png;base64,abcd" style='background:image-set("${TRACKER_2X}" 2x)'><div style="background:u\\72l(${POSTER})"></div>`,
				).html;
				assert.deepEqual(calls, []);
				assert.deepEqual(remoteUrls(html), []);
				assert.doesNotMatch(html, /image-set/);
			}
		}
	});
});

describe("a skeleton has the shape the mail gives its picture", () => {
	const shapeOf = (attributes: string): string | undefined => {
		const { html } = createEmailSanitizer({ skeletonImages: true })(
			`<img src="${TRACKER}" ${attributes} />`,
		);
		const src = /src="data:image\/svg\+xml,([^"]*)"/.exec(html)?.[1] ?? "";
		const svg = decodeURIComponent(src);
		assert.doesNotMatch(svg, /Image blocked/);
		return /width="([\d.]+)" height="([\d.]+)"/.exec(svg)?.slice(1).join("x");
	};

	for (const [attributes, shape] of [
		['width="600" height="80"', "600x80"],
		['style="width:600px;height:80px"', "600x80"],
		['width="600" height="80" style="width:100%;height:auto"', "600x80"],
		['style="width:100%;max-width:600px"', "600x120"],
		['width="24"', "24x24"],
		["", "320x120"],
	])
		test(attributes || "no size", () => {
			assert.equal(shapeOf(attributes), shape);
		});
});
