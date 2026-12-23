// Runs the publish tool with the real npm against a registry in this process,
// over a two-package repository small enough to need no install.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
	cpSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, beforeEach, describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";

const scripts = dirname(fileURLToPath(import.meta.url));

const packuments = new Map();
const tarballs = new Map();
let published = [];
let servesTarballs = true;

const keep = (packument) => {
	const known = packuments.get(packument.name);
	packuments.set(packument.name, {
		...packument,
		versions: { ...known?.versions, ...packument.versions },
	});
	for (const [file, { data }] of Object.entries(packument._attachments))
		tarballs.set(file, Buffer.from(data, "base64"));
	for (const version of Object.keys(packument.versions))
		published.push(`${packument.name}@${version}`);
};

const registry = createServer(async (request, response) => {
	const path = decodeURIComponent(new URL(request.url, "http://x").pathname);
	const answer = (status, body) => {
		response.writeHead(status);
		response.end(Buffer.isBuffer(body) ? body : JSON.stringify(body));
	};
	if (request.method === "PUT") {
		const chunks = await Array.fromAsync(request);
		keep(JSON.parse(Buffer.concat(chunks).toString()));
		return answer(201, {});
	}
	const [name, file] = path.slice(1).split("/-/");
	const found = file
		? servesTarballs && tarballs.get(file)
		: packuments.get(name);
	return found ? answer(200, found) : answer(404, { error: "Not found" });
});

let repo;
let env;

const write = (path, content) => {
	mkdirSync(dirname(join(repo, path)), { recursive: true });
	writeFileSync(
		join(repo, path),
		typeof content === "string" ? content : JSON.stringify(content),
	);
};

const writeRepo = () => {
	rmSync(repo, { recursive: true, force: true });
	write("package.json", { private: true, workspaces: ["packages/*"] });
	write("packages/ui/package.json", { name: "@remit/ui", version: "0.0.0" });
	write("packages/ui/index.js", "export const ui = 1;\n");
	write("packages/web-client/package.json", {
		name: "@remit/web-client",
		version: "0.0.0",
		files: ["index.js"],
		scripts: { build: "mkdir -p dist && cp index.js dist/" },
		peerDependencies: { "@remit/ui": "*" },
	});
	write("packages/web-client/index.js", "export const client = 1;\n");
	for (const path of ["publish-packages.mjs", "lib/registry-fetch.mjs"])
		cpSync(join(scripts, path), join(repo, "npm-scripts", path));
};

const manifests = () =>
	["ui", "web-client"].map((name) =>
		readFileSync(join(repo, "packages", name, "package.json"), "utf8"),
	);

const release = (...args) =>
	new Promise((resolve) => {
		execFile(
			process.execPath,
			[join(repo, "npm-scripts/publish-packages.mjs"), ...args],
			{ cwd: repo, env },
			(error, stdout, stderr) =>
				resolve({ code: error?.code ?? 0, output: `${stdout}${stderr}` }),
		);
	});

// The same files, packed by another zlib.
const recompress = (name, version) => {
	const file = `${name}-${version}.tgz`;
	const bytes = gzipSync(gunzipSync(tarballs.get(file)), { level: 1 });
	tarballs.set(file, bytes);
	const digest = createHash("sha512").update(bytes).digest("base64");
	const { dist } = packuments.get(name).versions[version];
	dist.integrity = `sha512-${digest}`;
	dist.shasum = createHash("sha1").update(bytes).digest("hex");
};

describe("publish-packages", () => {
	let root;
	let seeded;

	before(async () => {
		await new Promise((resolve) => registry.listen(0, "127.0.0.1", resolve));
		const host = `127.0.0.1:${registry.address().port}`;
		root = mkdtempSync(join(tmpdir(), "remit-publish-test-"));
		repo = join(root, "repo");
		writeFileSync(
			join(root, "npmrc"),
			`registry=http://${host}/\n//${host}/:_authToken=test\nprovenance=false\nupdate-notifier=false\n`,
		);
		env = {
			PATH: process.env.PATH,
			HOME: root,
			NPM_CONFIG_USERCONFIG: join(root, "npmrc"),
		};
		writeRepo();
		const { code, output } = await release();
		assert.equal(code, 0, output);
		assert.deepEqual(published, [
			"@remit/ui@0.0.1",
			"@remit/web-client@0.0.1",
			"@remit/web-client-dist@0.0.1",
		]);
		seeded = structuredClone([...packuments]);
	});

	after(() => {
		registry.close();
		registry.closeAllConnections();
		rmSync(root, { recursive: true, force: true });
	});

	beforeEach(() => {
		for (const [name, packument] of structuredClone(seeded))
			packuments.set(name, packument);
		published = [];
		servesTarballs = true;
		writeRepo();
		rmSync(join(root, ".npm"), { recursive: true, force: true });
	});

	it("dry-runs while the registry does not serve the tarballs yet", async () => {
		servesTarballs = false;
		const before = manifests();
		write("packages/web-client/index.js", "export const client = 2;\n");

		const { code, output } = await release("--dry-run");

		assert.equal(code, 0, output);
		assert.match(output, /@remit\/ui: skip \(identical to 0\.0\.1\)/);
		assert.match(output, /@remit\/web-client: publish 0\.0\.1 -> 0\.0\.2/);
		assert.match(output, /@remit\/web-client-dist: publish 0\.0\.1 -> 0\.0\.2/);
		assert.deepEqual(published, []);
		assert.deepEqual(manifests(), before);
	});

	it("puts the manifests back when a dry run fails", async () => {
		const path = join(repo, "packages/web-client/package.json");
		const manifest = JSON.parse(readFileSync(path, "utf8"));
		manifest.scripts.build = "exit 1";
		write("packages/web-client/package.json", manifest);
		const before = manifests();

		const { code } = await release("--dry-run");

		assert.equal(code, 1);
		assert.deepEqual(manifests(), before);
	});

	it("skips identical packages without their tarballs", async () => {
		servesTarballs = false;

		const { code, output } = await release();

		assert.equal(code, 0, output);
		assert.equal(output.match(/skip \(identical to 0\.0\.1\)/g)?.length, 3);
		assert.deepEqual(published, []);
	});

	it("stops a publish it cannot compare", async () => {
		servesTarballs = false;
		write("packages/ui/index.js", "export const ui = 2;\n");

		const { code, output } = await release();

		assert.equal(code, 1);
		assert.match(output, /npm error 404 Not Found - GET \S+ui-0\.0\.1\.tgz/);
		assert.deepEqual(published, []);
	});

	it("publishes only what changed, once", async () => {
		recompress("@remit/ui", "0.0.1");
		write("packages/web-client/index.js", "export const client = 2;\n");

		const { code, output } = await release();

		assert.equal(code, 0, output);
		assert.match(output, /@remit\/ui: skip \(identical to 0\.0\.1\)/);
		assert.deepEqual(published, [
			"@remit/web-client@0.0.2",
			"@remit/web-client-dist@0.0.2",
		]);
	});
});
