import assert from "node:assert/strict";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { assembleSite, SITE } from "./storybook-site.mjs";

describe("assembleSite", () => {
	let root;
	const build = (output, content) => {
		mkdirSync(join(root, output, "assets"), { recursive: true });
		writeFileSync(join(root, output, "index.html"), content);
		writeFileSync(join(root, output, "assets/a.js"), content);
	};

	beforeEach(() => {
		root = mkdtempSync(join(tmpdir(), "storybook-site-"));
	});
	afterEach(() => rmSync(root, { recursive: true, force: true }));

	it("puts each Storybook in its own directory, linked from the root page", () => {
		build("packages/ui/storybook-static", "the design system");
		build("packages/designs/storybook-static", "the designs");
		build(SITE, "an older site");
		assembleSite(root);

		const site = join(root, SITE);
		const links = [
			...readFileSync(join(site, "index.html"), "utf8").matchAll(
				/href="([^"]+)"/g,
			),
		].map(([, href]) => href);
		assert.deepEqual(links, ["design-system/", "designs/"]);
		const pages = links.map((href) =>
			readFileSync(join(site, href, "index.html"), "utf8"),
		);
		assert.deepEqual(pages, ["the design system", "the designs"]);
		assert.ok(existsSync(join(site, "designs/assets/a.js")));
		assert.ok(!existsSync(join(site, "assets")), "the older site is gone");
	});

	it("refuses to publish half a site", () => {
		build("packages/ui/storybook-static", "the design system");
		assert.throws(() => assembleSite(root), /packages\/designs/);
	});
});
