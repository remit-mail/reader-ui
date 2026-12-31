#!/usr/bin/env node
// Puts both built Storybooks in one directory, `storybook-static`, with a page
// that links them. The Pages workflows publish that directory as it is, at the
// site's root for main and under `pr/<number>/<sha>/` for a preview, so every
// link in it is relative.
//
// Main's root used to be the one Storybook there was. An old
// `/?path=/story/...` link now opens the page, which says where to look.
import { cpSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PACKAGE_ROOTS } from "./check-storybook-titles.mjs";

export const SITE = "storybook-static";

const STORYBOOKS = [
	{
		directory: "design-system",
		output: "packages/ui/storybook-static",
		name: "Design System",
		holds: "The components and tokens",
		roots: PACKAGE_ROOTS["packages/ui/src"],
	},
	{
		directory: "designs",
		output: "packages/designs/storybook-static",
		name: "Designs",
		holds: "The screens of the app, built and proposed",
		roots: PACKAGE_ROOTS["packages/designs/src"],
	},
];

const landingPage = () => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Remit reader Storybooks</title>
<style>
:root { color-scheme: light dark; }
body { font: 1rem/1.5 system-ui, sans-serif; max-width: 40rem; margin: 4rem auto; padding: 0 1rem; }
a { font-size: 1.25rem; }
</style>
</head>
<body>
<h1>Remit reader Storybooks</h1>
${STORYBOOKS.map(
	({ directory, name, holds, roots }) =>
		`<p><a href="${directory}/">${name}</a><br>${holds}: ${roots.map((root) => root.replace("/", "")).join(", ")}.</p>`,
).join("\n")}
<p>Did a link to a story bring you here? The stories moved into these two Storybooks. Open the one that lists the first word of the story's title.</p>
</body>
</html>
`;

export function assembleSite(root) {
	const site = join(root, SITE);
	rmSync(site, { recursive: true, force: true });
	for (const { directory, output } of STORYBOOKS) {
		cpSync(join(root, output), join(site, directory), { recursive: true });
	}
	writeFileSync(join(site, "index.html"), landingPage());
}

if (import.meta.filename === process.argv[1]) {
	assembleSite(join(import.meta.dirname, ".."));
}
