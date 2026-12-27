import "@remit/test-dom";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { foldQuotedHtml, splitQuotedText } from "./email-quote.js";

const folded = (html: string): { own: string; quoted: string | undefined } => {
	const root = document.createElement("div");
	root.innerHTML = html;
	foldQuotedHtml(root);
	const fold = root.querySelector("details");
	fold?.remove();
	fold?.querySelector("summary")?.remove();
	const words = (element?: Element | null) =>
		element?.textContent?.replace(/\s+/g, " ").trim();
	return { own: words(root) ?? "", quoted: words(fold) };
};

const gmail = (inside: string) =>
	`<div>Fine by me.</div><br><div class="gmail_quote"><div class="gmail_attr">On Tue, Priya wrote:<br></div>${inside}</div>`;

describe("a quote at the end of an HTML mail", () => {
	for (const [program, html] of [
		["Gmail", gmail('<blockquote class="gmail_quote">Tuesday?</blockquote>')],
		[
			"Apple Mail",
			'<div>Fine by me.<br><div><br><blockquote type="cite"><div>On Tue, Priya wrote:</div><div>Tuesday?</div></blockquote></div><br></div>',
		],
		[
			"Thunderbird",
			'<p>Fine by me.</p><div class="moz-cite-prefix">On Tue, Priya wrote:<br></div><blockquote type="cite">Tuesday?</blockquote>',
		],
	])
		it(`folds with the line above it, from ${program}`, () => {
			assert.deepEqual(folded(html), {
				own: "Fine by me.",
				quoted: "On Tue, Priya wrote:Tuesday?",
			});
		});

	it("stays when someone answered between or below the lines", () => {
		const answered = gmail(
			'<blockquote class="gmail_quote">Tuesday?</blockquote><div>Yes.</div><blockquote class="gmail_quote">Noon?</blockquote>',
		);
		assert.equal(folded(answered).quoted, undefined);
		assert.equal(
			folded('<blockquote type="cite">Tuesday?</blockquote><p>Yes.</p>').quoted,
			undefined,
		);
	});

	it("stays when it is all there is, or no quote of a mail", () => {
		assert.equal(
			folded('<blockquote type="cite">Tuesday?</blockquote>').quoted,
			undefined,
		);
		assert.equal(
			folded("<p>As they say:</p><blockquote>Less is more</blockquote>").quoted,
			undefined,
		);
	});
});

describe("a quote at the end of a plain-text mail", () => {
	it("comes apart from the mail, with the wrapped line above it", () => {
		assert.deepEqual(
			splitQuotedText(
				"Fine by me.\n\nOn Tuesday 3 June,\nPriya wrote:\n> Tuesday?\n>\n> Priya\n",
			),
			{
				own: "Fine by me.",
				quoted: "On Tuesday 3 June,\nPriya wrote:\n> Tuesday?\n>\n> Priya",
			},
		);
	});

	it("stays when someone answered between the lines", () => {
		const text = "On Tuesday, Priya wrote:\n> Tuesday?\nYes.\n> Noon?\nNo.";
		assert.deepEqual(splitQuotedText(text), { own: text, quoted: "" });
	});
});
