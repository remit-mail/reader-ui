import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import type { Plugin, PluginOption, ProxyOptions, UserConfig } from "vite";
import { spellcheckPlugin } from "../spellcheck/vite-plugin.ts";
import { spellcheckWorkerStub } from "../spellcheck/worker-stub.ts";
import type { RawRuntimeConfig } from "../src/runtime-config.ts";
import { type PwaOptions, pwaPlugins } from "./pwa/plugin.ts";

export interface WebClientPresetOptions {
	/** The module that calls `mountApp`, relative to the vite root. */
	entry: string;
	pwa?: PwaOptions;
	/** Written to `config.js` in the build; the package default otherwise. */
	runtimeConfig?: RawRuntimeConfig & Record<string, unknown>;
	/** The commit the bundle names; GITHUB_SHA or `git rev-parse HEAD` otherwise. */
	commit?: string;
	/** The reader release the host is made of, by its tag, such as `v0.59.0`. */
	release?: string;
}

const here = dirname(fileURLToPath(import.meta.url));
const compiled = !import.meta.url.endsWith(".ts");
const codeRoot = resolve(here, "..");
const packageRoot = compiled ? resolve(codeRoot, "..") : codeRoot;
const ENTRY_ID = "/@remit-web-client/entry";
const BUILD_TIME = new Date().toISOString();

const resolveGitSha = (): string => {
	if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
	try {
		return execSync("git rev-parse HEAD", { encoding: "utf8" }).trim();
	} catch {
		return "dev";
	}
};

const isPageRequest = (req: IncomingMessage): boolean =>
	req.method === "GET" &&
	(req.headers.accept ?? "").includes("text/html") &&
	!(req.url ?? "").startsWith("/api");

const indexHtml = (entry: string): Plugin => {
	const template = (): string =>
		readFileSync(join(codeRoot, "harness", "index.html"), "utf8");
	let indexPath = "";
	let entryPath = "";
	return {
		name: "remit-web-client-index-html",
		config: () => ({ build: { rollupOptions: { input: "index.html" } } }),
		configResolved(config) {
			indexPath = resolve(config.root, "index.html");
			entryPath = resolve(config.root, entry);
		},
		resolveId(id) {
			if (id === ENTRY_ID) return entryPath;
			if (resolve(dirname(indexPath), id) === indexPath) return indexPath;
			return null;
		},
		load(id) {
			return id === indexPath ? template() : null;
		},
		configureServer(server) {
			return () => {
				server.middlewares.use(
					async (
						req: IncomingMessage,
						res: ServerResponse,
						next: () => void,
					) => {
						if (!isPageRequest(req)) return next();
						const html = await server.transformIndexHtml(
							req.url ?? "/",
							template(),
						);
						res.setHeader("Content-Type", "text/html");
						res.end(html);
					},
				);
			};
		},
	};
};

/**
 * `config.js` names the build, so that a release which changes no script leaves
 * every script its name. The entry's name lets a page see that this file belongs
 * to another build.
 */
const runtimeConfigFile = (
	commit: string,
	release: string | undefined,
	runtimeConfig?: RawRuntimeConfig & Record<string, unknown>,
): Plugin => {
	const assign = (body: string): string =>
		`window.__REMIT_CONFIG__ = ${body};\n`;
	const serve =
		(body: string | undefined) =>
		(req: IncomingMessage, res: ServerResponse, next: () => void): void => {
			if (req.url !== "/config.js" || body === undefined) {
				next();
				return;
			}
			res.setHeader("Content-Type", "application/javascript");
			res.end(assign(body));
		};
	const override = process.env.REMIT_RUNTIME_CONFIG;
	let base = "/";
	return {
		name: "remit-web-client-runtime-config",
		configResolved(config) {
			base = config.base;
		},
		configureServer(server) {
			server.middlewares.use(
				serve(override ?? (runtimeConfig && JSON.stringify(runtimeConfig))),
			);
		},
		configurePreviewServer(server) {
			server.middlewares.use(serve(override));
		},
		generateBundle(_options, bundle) {
			const entry = Object.values(bundle).find(
				(file) => file.type === "chunk" && file.isEntry,
			);
			if (!entry) throw new Error("The build has no entry script");
			const config = runtimeConfig
				? assign(JSON.stringify(runtimeConfig))
				: readFileSync(join(packageRoot, "public", "config.js"), "utf8");
			this.emitFile({
				type: "asset",
				fileName: "config.js",
				source: `${config}window.__REMIT_CONFIG__.build = ${JSON.stringify({ commit, release, time: BUILD_TIME, entry: base + entry.fileName })};\n`,
			});
		},
	};
};

/**
 * What every page needs from npm, in a script that changes only with it. A
 * package listed here is downloaded whole by the first page, so one that only a
 * lazy route needs stays out.
 */
const LIBRARIES =
	/\/node_modules\/(?:@base-ui|@floating-ui|react|react-dom|scheduler|use-sync-external-store|@tanstack\/(?:react-router|router-core|react-store|store|history|react-query|query-core)|zod|tailwind-merge|i18next|react-i18next|i18next-browser-languagedetector|i18next-http-backend)\//;
const librariesChunk = (id: string): string | undefined =>
	LIBRARIES.test(id) ? "libraries" : undefined;

const routes = (): PluginOption =>
	tanstackRouter({
		target: "react",
		autoCodeSplitting: true,
		routesDirectory: join(codeRoot, "src", "routes"),
		generatedRouteTree: join(
			codeRoot,
			"src",
			compiled ? "routeTree.gen.js" : "routeTree.gen.ts",
		),
		disableTypes: compiled,
		routeFileIgnorePattern: "\\.d\\.ts$",
	});

const backendProxy = (): Record<string, ProxyOptions> => {
	const target = `http://localhost:${process.env.VITE_PROXY_BACKEND_PORT ?? "5433"}`;
	return {
		"/api/auth": { target, changeOrigin: true },
		"/api": {
			target,
			changeOrigin: true,
			rewrite: (path: string) => path.replace(/^\/api/, ""),
		},
		"/content": { target, changeOrigin: true },
		"/feeds/calendar": { target, changeOrigin: true },
		"/outbox-upload": { target, changeOrigin: true },
	};
};

const allowedHosts = (): string[] | undefined =>
	process.env.VITE_ALLOWED_HOST ? [process.env.VITE_ALLOWED_HOST] : undefined;

export const webClientPreset = ({
	entry,
	runtimeConfig,
	commit = resolveGitSha(),
	release,
	pwa,
}: WebClientPresetOptions): UserConfig => ({
	plugins: [
		indexHtml(entry),
		runtimeConfigFile(commit, release, runtimeConfig),
		routes(),
		react(),
		tailwindcss(),
		spellcheckPlugin(),
		spellcheckWorkerStub(),
		pwaPlugins(packageRoot, pwa),
	],
	publicDir: join(packageRoot, "public"),
	build: {
		rollupOptions: { output: { manualChunks: librariesChunk } },
	},
	define: {
		__REMIT_PWA_ENABLED__: JSON.stringify(pwa?.enabled ?? false),
		__REMIT_PWA_NAVIGATION_DENYLIST__: JSON.stringify(
			pwa?.navigationDenylist ?? [],
		),
		// For the service worker only: in a script they rename it on every release.
		__APP_SHA__: JSON.stringify(commit),
		__APP_BUILD_TIME__: JSON.stringify(BUILD_TIME),
	},
	server: {
		host: "0.0.0.0",
		allowedHosts: allowedHosts(),
		proxy: backendProxy(),
	},
	preview: {
		host: "0.0.0.0",
		allowedHosts: allowedHosts(),
		proxy: backendProxy(),
	},
});
