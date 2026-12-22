import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { DESKTOP_MEDIA_QUERY } from "@remit/ui";
import { compile } from "@tailwindcss/node";

const here = dirname(fileURLToPath(import.meta.url));

const entryStylesheets = {
	app: resolve(here, "../index.css"),
	workbench: resolve(here, "../../../workbench/.storybook/tailwind.css"),
};

/**
 * The media condition Tailwind wraps a utility in, read back off the compiled
 * stylesheet. Building one candidate at a time keeps a single rule inside the
 * block, so the prelude immediately precedes it.
 */
const compiledMediaConditionFor = async (
	stylesheet: string,
	utility: string,
): Promise<string> => {
	const compiler = await compile(await readFile(stylesheet, "utf8"), {
		base: dirname(stylesheet),
		onDependency: () => undefined,
	});
	const css = compiler.build([utility]);
	const escaped = utility.replace(/:/g, "\\\\:");
	const match = css.match(
		new RegExp(`@media ([^\\n{]+?)\\s*\\{\\s*\\.${escaped}\\s*\\{`),
	);
	assert.ok(match, `${utility} emitted no media-wrapped rule in ${stylesheet}`);
	return match[1];
};

describe("the desktop variant and the desktop hooks gate on the same condition", () => {
	// Regression: the desktop gate used to be a bare 1024px width, so a large
	// tablet in portrait — exactly 1024px wide — got the four-pane desktop
	// shell. Two systems encode the gate: DESKTOP_MEDIA_QUERY drives the JS
	// hooks, and the `desktop` variant (declared in @remit/ui's token sheet)
	// drives the CSS chrome. If either moves alone the app splits in half.
	for (const [name, stylesheet] of Object.entries(entryStylesheets)) {
		it(`compiles desktop:hidden in the ${name} stylesheet to DESKTOP_MEDIA_QUERY`, async () => {
			assert.equal(
				await compiledMediaConditionFor(stylesheet, "desktop:hidden"),
				DESKTOP_MEDIA_QUERY,
			);
		});
	}
});
