#!/usr/bin/env node
// Puts both built Storybooks in one directory, `storybook-static`, with a page
// that links them. The Pages workflows publish that directory as it is, at the
// site's root for main and under `pr/<number>/<sha>/` for a preview, so every
// link in it is relative.
//
// Main's root used to be the one Storybook there was. An old
// `/?path=/story/...` link now opens the page, which says where to look.
import { cpSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const SITE = "storybook-static";

const STORYBOOKS = [
	{
		directory: "design-system",
		output: "packages/ui/storybook-static",
		name: "Design System",
		holds:
			"The components and tokens: Primitives, Overlays, Feedback, Layout, Text editing and Design System.",
	},
	{
		directory: "designs",
		output: "packages/designs/storybook-static",
		name: "Designs",
		holds:
			"The screens of the app, built and proposed: App, Sign in, Onboarding, Mail, Calendar, Settings and MCP.",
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
	({ directory, name, holds }) =>
		`<p><a href="${directory}/">${name}</a><br>${holds}</p>`,
).join("\n")}
<p>Did a link to a story bring you here? The stories moved into these two Storybooks. Open the one that lists the first word of the story's title.</p>
</body>
</html>
`;

export function assembleSite(root) {
	const site = join(root, SITE);
	rmSync(site, { recursive: true, force: true });
	for (const { directory, output } of STORYBOOKS) {
		const built = join(root, output);
		if (!existsSync(join(built, "index.html"))) {
			throw new Error(`${output} holds no built Storybook`);
		}
		cpSync(built, join(site, directory), { recursive: true });
	}
	writeFileSync(join(site, "index.html"), landingPage());
}

if (import.meta.filename === process.argv[1]) {
	assembleSite(join(import.meta.dirname, ".."));
}
