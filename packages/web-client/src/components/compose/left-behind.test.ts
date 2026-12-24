import "@remit/test-dom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { RemitImapBodyPartResponse } from "@remit/api-http-client/types.gen.ts";
import {
	forwardedFiles,
	mayMissFiles,
	picturesLeftBehind,
} from "./left-behind";

const part = (over: object) =>
	({
		isMultipart: false,
		contentUrl: "/content/1",
		partPath: "1",
		...over,
	}) as RemitImapBodyPartResponse;

const html = part({ mediaType: "TEXT", mediaSubtype: "HTML" });
const picture = part({
	mediaType: "IMAGE",
	mediaSubtype: "PNG",
	partPath: "2",
	disposition: "inline",
	contentId: "<boat@example.com>",
});
const WRITTEN = '<p>Look</p><img src="data:image/png;base64,iVBORw0KGgo=">';
const WEB = '<img src="https://example.com/map.png">';

const cases: [string, RemitImapBodyPartResponse[], string, string[]][] = [
	["only text", [html], "<p>Hi</p>", []],
	["a picture with a part of its own", [html, picture], WRITTEN, []],
	[
		"a picture that is written into the text",
		[html],
		WRITTEN,
		["a picture in the message"],
	],
	[
		"pictures that it loads from the web, beside one that comes along",
		[html, picture],
		`${WRITTEN}${WEB}${WEB}`,
		["pictures from the web"],
	],
	[
		"an icon and a tracking pixel",
		[html],
		'<img src="data:image/png;base64,iVBORw0KGgo=" width="24" height="24"><img src="https://example.com/p" style="width:1px;height:1px">',
		[],
	],
	[
		"a wide picture of one line of text",
		[html],
		'<img src="//example.com/line.png" width="400" height="28">',
		["pictures from the web"],
	],
	[
		"a picture that the mail refers to and doesn't hold",
		[html],
		'<img src="cid:boat@example.com">',
		[],
	],
];

describe("the pictures that a forward can't take along", () => {
	for (const [name, parts, body, expected] of cases)
		it(name, () =>
			assert.deepEqual(
				picturesLeftBehind(parts, { kind: "html", body }),
				expected,
			),
		);
});

it("a picture without a name is listed under the name it gets", () => {
	assert.deepEqual(
		forwardedFiles([html, picture]).map(({ filename }) => filename),
		["picture.png"],
	);
});

it("a forward can miss files only when it was saved before they came along", () => {
	const text =
		"See this.\n\n---------- Forwarded message ----------\nFrom: Dana";
	assert.ok(mayMissFiles(Date.UTC(2026, 11, 1), text));
	assert.ok(!mayMissFiles(Date.UTC(2027, 5, 1), text));
	assert.ok(!mayMissFiles(Date.UTC(2026, 11, 1), "See this."));
});
