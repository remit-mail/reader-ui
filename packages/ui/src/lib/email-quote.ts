/**
 * Where the older mail starts that a reply quotes in full under its own text.
 *
 * Only a quote with nothing after it counts. An answer between the lines, or
 * below them, belongs with the quote, so such a mail stays whole. So does one
 * that is nothing but a quote.
 */

/** The marks that mail programs put on a quote. A bare `blockquote` can be anything. */
const QUOTE =
	'blockquote[type="cite" i], blockquote.gmail_quote, blockquote.protonmail_quote';

/** "On 3 June, Priya Shah wrote:", in any language. */
const isAttribution = (text: string): boolean =>
	text.endsWith(":") && text.length < 300;

const textOf = (range: Range): string => {
	const part = range.cloneContents();
	for (const style of part.querySelectorAll("style")) style.remove();
	return part.textContent?.trim() ?? "";
};

const isBlank = (node: Node): boolean =>
	node.textContent?.trim() === "" &&
	!(
		node instanceof Element &&
		(node.matches("img") || node.querySelector("img"))
	);

/** The block that says who wrote the quote and when, right above it. */
const attributionOf = (quote: Element, root: Element): Element | undefined => {
	let block: Element = quote;
	while (block !== root) {
		let above = block.previousSibling;
		while (above && isBlank(above)) above = above.previousSibling;
		if (above)
			return above instanceof Element &&
				isAttribution(above.textContent?.trim() ?? "")
				? above
				: undefined;
		if (!block.parentElement) return undefined;
		block = block.parentElement;
	}
	return undefined;
};

/** Puts the quote a mail ends with behind "Show quoted text", in place. */
export const foldQuotedHtml = (root: HTMLElement): void => {
	const quote = root.querySelector(QUOTE);
	if (!quote) return;
	const range = document.createRange();
	range.selectNodeContents(root);
	range.setStartAfter(quote);
	if (textOf(range) !== "") return;

	const first = attributionOf(quote, root) ?? quote;
	range.selectNodeContents(root);
	range.setEndBefore(first);
	if (textOf(range) === "") return;

	const fold = document.createElement("details");
	fold.className = "remit-quote";
	const summary = document.createElement("summary");
	summary.textContent = "Show quoted text";
	first.before(fold);
	while (fold.nextSibling) fold.append(fold.nextSibling);
	fold.prepend(summary);
};

/** The style of the fold. Once open it stays open, so its line goes. */
export const QUOTE_FOLD_CSS = `
.remit-quote > summary {
  padding: 12px 0;
  font-size: 14px;
  opacity: 0.7;
  cursor: pointer;
}
.remit-quote[open] > summary {
  display: none;
}
`;

const QUOTED_LINE = /^\s*>/;

/** The same for a plain-text mail: its own text, and the quote it ends with. */
export const splitQuotedText = (
	text: string,
): { own: string; quoted: string } => {
	const whole = { own: text, quoted: "" };
	const lines = text.trimEnd().split("\n");
	const start = lines.findIndex((line) => QUOTED_LINE.test(line));
	if (start === -1) return whole;
	const isQuote = lines
		.slice(start)
		.every((line) => QUOTED_LINE.test(line) || line.trim() === "");
	if (!isQuote) return whole;

	let from = start;
	while (from > 0 && lines[from - 1].trim() === "") from--;
	// The line above can be wrapped.
	let above = from;
	while (above > 0 && lines[above - 1].trim() !== "") above--;
	if (isAttribution(lines.slice(above, from).join(" ").trim())) from = above;
	else from = start;

	const own = lines.slice(0, from).join("\n").trimEnd();
	return own.trim() === ""
		? whole
		: { own, quoted: lines.slice(from).join("\n") };
};
