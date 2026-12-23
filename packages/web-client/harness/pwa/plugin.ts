import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PluginOption } from "vite";

export interface PwaOptions {
	enabled: boolean;
	/** Web app manifest members, written over the default manifest. */
	manifestOverrides?: Record<string, unknown>;
	/** Host-owned paths excluded from shell navigation, including descendants. */
	navigationDenylist?: readonly string[];
	/** Stage required host assets before the precache is generated. */
	beforePrecache?: (outDir: string) => Promise<void>;
}

const filesIn = (directory: string): string[] =>
	readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory()
			? filesIn(join(directory, entry.name)).map(
					(name) => `${entry.name}/${name}`,
				)
			: [entry.name],
	);

/**
 * What a page fetches when it needs it, and does without offline: the composer's
 * dictionaries, and the monitoring client that most hosts never load.
 */
const ON_DEMAND = ["spellcheck/", "assets/aws-rum-"];

export const completePrecache = <T extends { url: string }>(
	entries: T[],
	files: string[],
): T[] => {
	const urls = new Set(entries.map(({ url }) => url));
	const missing = files.filter(
		(name) =>
			!name.endsWith(".map") &&
			name !== "sw.js" &&
			!ON_DEMAND.some((prefix) => name.startsWith(prefix)) &&
			!urls.has(name),
	);
	for (const required of ["index.html", "config.js"]) {
		if (!urls.has(required)) missing.push(required);
	}
	if (missing.length)
		throw new Error(`Incomplete PWA precache: ${missing.join(", ")}`);
	return entries.map((entry) => ({
		...entry,
		url: entry.url === "index.html" ? "/" : entry.url,
	}));
};

export const pwaPlugins = async (
	packageRoot: string,
	options?: PwaOptions,
): Promise<PluginOption[]> => {
	if (!options?.enabled) return [];
	// An optional peer: a host that builds without the PWA does not install it.
	const { VitePWA } = await import("vite-plugin-pwa");
	let outDir = "";
	const manifest = {
		...JSON.parse(
			readFileSync(join(packageRoot, "public/manifest.webmanifest"), "utf8"),
		),
		...options.manifestOverrides,
		id: "/",
		start_url: "/",
		scope: "/",
	};
	return [
		{
			name: "remit-pwa-root",
			configResolved(config) {
				if (config.base !== "/")
					throw new Error("The PWA requires base / and scope /");
				outDir = join(config.root, config.build.outDir);
			},
			generateBundle() {
				this.emitFile({
					type: "asset",
					fileName: "manifest.webmanifest",
					source: JSON.stringify(manifest),
				});
			},
		},
		VitePWA({
			strategies: "injectManifest",
			integration: {
				beforeBuildServiceWorker: async () => {
					await options.beforePrecache?.(outDir);
				},
			},
			srcDir: dirname(fileURLToPath(import.meta.url)),
			filename: import.meta.url.endsWith(".ts") ? "sw.ts" : "sw.js",
			scope: "/",
			injectRegister: false,
			manifest: false,
			includeManifestIcons: false,
			injectManifest: {
				rollupFormat: "iife",
				globPatterns: ["**/*"],
				globIgnores: [
					"**/*.map",
					"sw.js",
					...ON_DEMAND.map((prefix) => `${prefix}**`),
				],
				maximumFileSizeToCacheInBytes: 64 * 1024 * 1024,
				manifestTransforms: [
					async (entries) => {
						return {
							manifest: completePrecache(entries, filesIn(outDir)),
							warnings: [],
						};
					},
				],
			},
		}),
	];
};
