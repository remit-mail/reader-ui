import "@remit/test-dom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { RemitImapBodyPartResponse } from "@remit/api-http-client/types.gen.ts";
import { leftBehind } from "./left-behind";

const part = (over: object) =>
	({
		isMultipart: false,
		contentUrl: "/content/1",
		partPath: "1",
		...over,
	}) as RemitImapBodyPartResponse;

const html = part({ mediaType: "TEXT", mediaSubtype: "HTML" });
const plain = part({ mediaType: "TEXT", mediaSubtype: "PLAIN" });
const pdf = part({
	mediaType: "APPLICATION",
	mediaSubtype: "PDF",
	disposition: "attachment",
	dispositionFilename: "report.pdf",
});
const picture = (over: object = {}) =>
	part({
		mediaType: "IMAGE",
		mediaSubtype: "PNG",
		disposition: "inline",
		dispositionFilename: "image001.png",
		contentId: "<boat@example.com>",
		...over,
	});
const showing = (body: string) => ({ kind: "html", body }) as const;
const PASTED = '<p>Look</p><img src="cid:boat@example.com">';

const cases: [string, Parameters<typeof leftBehind>, string[]][] = [
	["only text", [[plain, html], showing("<p>Hi</p>")], []],
	["an attached file", [[html, pdf], showing("<p>Hi</p>")], ["report.pdf"]],
	[
		"a pasted picture",
		[[html, picture()], showing(PASTED)],
		["a picture in the text"],
	],
	[
		"a file and pictures, one of them from the web",
		[
			[html, pdf, picture()],
			showing(`${PASTED}<img src="https://example.com/map.png">`),
		],
		["report.pdf", "2 pictures in the text"],
	],
	[
		"a picture that is attached and shown, once",
		[[html, picture({ disposition: "attachment" })], showing(PASTED)],
		["image001.png"],
	],
	[
		"a picture that is attached and shown as an icon",
		[
			[html, picture({ disposition: "attachment" })],
			showing('<img src="cid:boat@example.com" width="24" height="24">'),
		],
		["image001.png"],
	],
	[
		"a signature that the mail doesn't call a file",
		[
			[
				plain,
				part({ mediaType: "APPLICATION", mediaSubtype: "PGP-SIGNATURE" }),
			],
			undefined,
		],
		[],
	],
	[
		"a file between the text, which the mail doesn't call an attachment",
		[[plain, part({ ...pdf, disposition: "inline" })], undefined],
		["report.pdf"],
	],
	[
		"an icon and a tracking pixel",
		[
			[html, picture()],
			showing(
				'<p>Hi</p><img src="cid:boat@example.com" width="24" height="24"><img src="https://example.com/p" style="width:1px;height:1px">',
			),
		],
		[],
	],
	[
		"a wide picture of one line of text",
		[
			[html, picture()],
			showing('<img src="cid:boat@example.com" width="400" height="28">'),
		],
		["a picture in the text"],
	],
	[
		"a picture that the mail refers to and doesn't hold",
		[[html], showing(PASTED)],
		[],
	],
	[
		"the files of a mail that is attached itself",
		[
			[
				html,
				part({
					mediaType: "MESSAGE",
					mediaSubtype: "RFC822",
					partPath: "2",
					dispositionFilename: "lunch.eml",
				}),
				part({ ...pdf, partPath: "2.1" }),
			],
			showing("<p>Hi</p>"),
		],
		["lunch.eml"],
	],
];

describe("what a forward leaves behind", () => {
	for (const [name, input, expected] of cases)
		it(name, () => assert.deepEqual(leftBehind(...input), expected));
});
