import assert from "node:assert/strict";

const inWords = (text: string): string =>
	` ${text.split(/\W+/).filter(Boolean).join(" ")} `;

/**
 * "Report an issue" opens a public issue with the words of its notice. Notices
 * quote the subject of a mail, so none of what is quoted may be in a report.
 */
export const assertReportsHoldNoMail = (): void => {
	const quotes = (document.body.textContent ?? "").matchAll(/"([^"]+)"/g);
	const quoted = [...quotes].map(([, words]) => words);
	for (const { href } of document.querySelectorAll<HTMLAnchorElement>(
		'a[href*="/issues/new"]',
	)) {
		const { searchParams } = new URL(href);
		const report = `${searchParams.get("title")}\n${searchParams.get("body")}`;
		// Whole words: a report says "(none)", and a subject can be "one".
		for (const words of quoted)
			assert.ok(
				!inWords(report).includes(inWords(words)),
				`"${words}" is in a public report`,
			);
		assert.doesNotMatch(report, /@example\.com/);
	}
};
