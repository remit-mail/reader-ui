#!/usr/bin/env node
// Registry-gated publishing for every publishable @remit/* package in this
// repo: the workspace packages under packages/ and the built web client. The
// public registry is the single source of truth for versions —
// there are no changeset files and no committed version bumps.
//
// Per package each run: pack the output under the version currently on the
// registry and compare the two. Identical -> skip. Different -> publish a patch
// bump over the registry's latest. Absent -> seed 0.0.1.
//
// npm packs the same content to the same bytes, so a tarball whose integrity is
// the one the registry lists is identical, and nothing is downloaded. The
// registry lists a version minutes before it serves the tarball, and a dry run
// must pass in that time, so it reads any other integrity as a change. Another
// npm or zlib can also pack the same content to other bytes, so a publish then
// compares a hash of the file contents, and stops when it cannot have the
// published tarball. Idempotent and safe on every run.
//
// Version bumps are written into the working-tree manifest only when actually
// publishing (never in dry-run) and are never committed — CI runs on an ephemeral
// checkout.
//
// Usage: publish-packages.mjs [--dry-run]
//   --dry-run  compute and print each decision, pack-check, never publish.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
	isMissingPackage,
	isMissingTarball,
	withVersionPropagation,
} from "./lib/registry-fetch.mjs";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const dryRun = process.argv.includes("--dry-run");

const repositoryUrl = "git+https://github.com/remit-mail/reader-ui.git";

const generated = [
	// The built web client as a static-asset data package: index.html, the
	// hashed asset bundle, locales, and the default runtime config.js
	// (better-auth self-host). A deployment installs it and replaces config.js
	// with its own values instead of building the client from source. `build`
	// runs the vite build (which empties dist/) before the manifest is
	// synthesized into it, so packing sees a fresh tree.
	{
		dir: "packages/web-client/dist",
		name: "@remit/web-client-dist",
		peerDependencies: {},
		build: ["npm", ["run", "build", "-w", "@remit/web-client"]],
		manifest: {
			name: "@remit/web-client-dist",
			version: "0.0.0",
			description:
				"Built Remit web client — static assets and the default runtime config.",
			files: ["**/*"],
		},
	},
];

const run = (cmd, args, opts = {}) =>
	execFileSync(cmd, args, { encoding: "utf8", ...opts });

const readManifest = (dir) =>
	JSON.parse(readFileSync(join(repoRoot, dir, "package.json"), "utf8"));

// Publishable workspace packages: everything under packages/ not marked private.
const workspacePackages = () => {
	const out = [];
	for (const name of readdirSync(join(repoRoot, "packages"))) {
		const dir = join("packages", name);
		let manifest;
		try {
			manifest = readManifest(dir);
		} catch {
			continue;
		}
		if (manifest.private) continue;
		out.push({ dir, name: manifest.name, kind: "workspace" });
	}
	return out;
};

const walkFiles = (root) => {
	const out = [];
	const recurse = (current) => {
		for (const entry of readdirSync(current)) {
			const path = join(current, entry);
			if (statSync(path).isDirectory()) recurse(path);
			else out.push(path);
		}
	};
	recurse(root);
	return out;
};

// Hash of an extracted package: version normalized to a constant, then the
// sha256 of each file's bytes combined with its path, ordered by path. The same
// function runs over the freshly packed output and the downloaded registry
// tarball, so equal content yields equal hashes regardless of version or tar
// metadata.
const hashPackageDir = (packageDir) => {
	const manifestPath = join(packageDir, "package.json");
	const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
	manifest.version = "0.0.0";
	writeFileSync(manifestPath, JSON.stringify(manifest));

	const files = walkFiles(packageDir)
		.map((path) => relative(packageDir, path))
		.sort();
	const combined = createHash("sha256");
	for (const rel of files) {
		const fileHash = createHash("sha256")
			.update(readFileSync(join(packageDir, rel)))
			.digest("hex");
		combined.update(`${fileHash}\0${rel}\n`);
	}
	return combined.digest("hex");
};

const withTempDir = (fn) => {
	const dir = mkdtempSync(join(tmpdir(), "remit-pack-"));
	try {
		return fn(dir);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
};

const tarballIn = (tempDir) =>
	join(
		tempDir,
		readdirSync(tempDir).find((f) => f.endsWith(".tgz")),
	);

const extractedTarballDir = (tempDir) => {
	run("tar", ["-xzf", tarballIn(tempDir), "-C", tempDir]);
	return join(tempDir, "package");
};

const packFresh = (pkgDir) =>
	withTempDir((tempDir) => {
		run("npm", ["pack", "--pack-destination", tempDir, "--loglevel=error"], {
			cwd: join(repoRoot, pkgDir),
		});
		const digest = createHash("sha512")
			.update(readFileSync(tarballIn(tempDir)))
			.digest("base64");
		return {
			integrity: `sha512-${digest}`,
			contentHash: hashPackageDir(extractedTarballDir(tempDir)),
		};
	});

// The version this compares against was read from the packument a moment ago,
// which is ahead of the replicas. The pack is retried while that is what ETARGET
// means, and the last attempt's failure ends the run. A listed version whose
// tarball is not served yet takes minutes, so that ends the run at once.
const publishedContentHash = (name, version) =>
	withTempDir((tempDir) => {
		try {
			withVersionPropagation(() =>
				run(
					"npm",
					[
						"pack",
						`${name}@${version}`,
						"--pack-destination",
						tempDir,
						"--loglevel=error",
					],
					{
						cwd: repoRoot,
					},
				),
			);
		} catch (error) {
			if (!isMissingTarball(error)) throw error;
			throw new Error(
				`npm lists ${name}@${version} but does not serve its tarball yet, so ${name} cannot be compared and is not published. Run this again in 15 minutes.`,
				{ cause: error },
			);
		}
		return hashPackageDir(extractedTarballDir(tempDir));
	});

const registryLatest = (name) => {
	try {
		const listed = JSON.parse(
			run(
				"npm",
				[
					"view",
					name,
					"version",
					"dist.integrity",
					"--json",
					"--loglevel=error",
				],
				{ cwd: repoRoot, stdio: ["ignore", "pipe", "pipe"] },
			),
		);
		return { version: listed.version, integrity: listed["dist.integrity"] };
	} catch (error) {
		if (isMissingPackage(error)) return null;
		throw error;
	}
};

const isPublished = (name, latest, fresh) => {
	if (fresh.integrity === latest.integrity) return true;
	if (dryRun) return false;
	return publishedContentHash(name, latest.version) === fresh.contentHash;
};

const patchBump = (version) => {
	const [major, minor, patch] = version.split(".").map(Number);
	return `${major}.${minor}.${patch + 1}`;
};

const setVersion = (pkgDir, version) => {
	const manifestPath = join(repoRoot, pkgDir, "package.json");
	const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
	manifest.version = version;
	writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
};

const synthesizeManifest = ({ dir, manifest }) => {
	if (!manifest) return;
	writeFileSync(
		join(repoRoot, dir, "package.json"),
		`${JSON.stringify(manifest, null, 2)}\n`,
	);
};

const stampGeneratedMetadata = ({ dir, peerDependencies }) => {
	const manifestPath = join(repoRoot, dir, "package.json");
	const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
	manifest.license = "MIT";
	manifest.publishConfig = { ...manifest.publishConfig, access: "public" };
	manifest.repository = { type: "git", url: repositoryUrl };
	if (Object.keys(peerDependencies).length > 0) {
		manifest.peerDependencies = {
			...manifest.peerDependencies,
			...peerDependencies,
		};
	}
	writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
};

// One package failing must not abandon the rest of the run, so this reports the
// outcome instead of throwing; the caller collects failures and exits non-zero.
// Verbose, because npm logs a refused trusted-publishing token exchange only at
// that level and otherwise reports it as a bare ENEEDAUTH.
const publish = (pkgDir) => {
	const { error, status, signal } = spawnSync(
		"npm",
		["publish", "--access", "public", "--loglevel=verbose"],
		{ cwd: join(repoRoot, pkgDir), stdio: "inherit" },
	);
	if (error) return { ok: false, error: error.message };
	if (signal) return { ok: false, error: `npm publish killed by ${signal}` };
	if (status !== 0) return { ok: false, error: `npm publish exited ${status}` };
	return { ok: true };
};

const packCheck = (pkgDir) =>
	run("npm", ["pack", "--dry-run", "--loglevel=error"], {
		cwd: join(repoRoot, pkgDir),
		stdio: "inherit",
	});

if (!dryRun)
	console.log(`\nPublishing with npm ${run("npm", ["--version"]).trim()}\n`);

const DEPENDENCY_FIELDS = ["dependencies", "peerDependencies"];

const siblingsOf = (pkg, names) => {
	const manifest = readManifest(pkg.dir);
	return DEPENDENCY_FIELDS.flatMap((field) =>
		Object.keys(manifest[field] ?? {}).filter((name) => names.has(name)),
	);
};

// A package publishes after every sibling it depends on, so the version it
// names is one the registry already holds.
const inDependencyOrder = (pkgs) => {
	const names = new Set(pkgs.map((pkg) => pkg.name));
	const ordered = [];
	const placed = new Set();
	while (ordered.length < pkgs.length) {
		const ready = pkgs.filter(
			(pkg) =>
				!placed.has(pkg.name) &&
				siblingsOf(pkg, names).every((name) => placed.has(name)),
		);
		if (ready.length === 0)
			throw new Error("the workspace packages depend on each other in a cycle");
		for (const pkg of ready) {
			ordered.push(pkg);
			placed.add(pkg.name);
		}
	}
	return ordered;
};

// The published manifest names the exact sibling version it was built against,
// so a change to @remit/ui changes @remit/web-client's content and republishes
// it. The workspace manifest says "*" again once the run is over.
const stampSiblings = (pkg, versions) => {
	const manifestPath = join(repoRoot, pkg.dir, "package.json");
	const original = readFileSync(manifestPath, "utf8");
	const manifest = JSON.parse(original);
	for (const field of DEPENDENCY_FIELDS) {
		for (const name of Object.keys(manifest[field] ?? {})) {
			if (versions.has(name)) manifest[field][name] = versions.get(name);
		}
	}
	writeFileSync(manifestPath, `${JSON.stringify(manifest, null, "\t")}\n`);
	return () => writeFileSync(manifestPath, original);
};

const packages = [...inDependencyOrder(workspacePackages()), ...generated];
const summary = [];
const failures = [];
const resolved = new Map();
const restores = [];
const workspaceNames = new Set(workspacePackages().map((pkg) => pkg.name));

for (const pkg of packages) {
	if (pkg.kind === "workspace") {
		const unresolved = siblingsOf(pkg, workspaceNames).filter(
			(name) => !resolved.has(name),
		);
		if (unresolved.length > 0) {
			failures.push({
				name: pkg.name,
				version: "-",
				error: `not published: ${unresolved.join(", ")} did not publish`,
			});
			continue;
		}
		restores.push(stampSiblings(pkg, resolved));
	} else {
		if (pkg.build)
			run(pkg.build[0], pkg.build[1], { cwd: repoRoot, stdio: "inherit" });
		synthesizeManifest(pkg);
		stampGeneratedMetadata(pkg);
	}
	const latest = registryLatest(pkg.name);
	if (latest !== null) setVersion(pkg.dir, latest.version);
	const fresh = packFresh(pkg.dir);

	let target;
	if (latest === null) {
		target = "0.0.1";
		summary.push({
			name: pkg.name,
			decision: `seed ${target} (not on registry)`,
		});
	} else if (isPublished(pkg.name, latest, fresh)) {
		summary.push({
			name: pkg.name,
			decision: `skip (identical to ${latest.version})`,
		});
		resolved.set(pkg.name, latest.version);
		continue;
	} else {
		target = patchBump(latest.version);
		summary.push({
			name: pkg.name,
			decision: `publish ${latest.version} -> ${target}`,
		});
	}

	if (dryRun) {
		packCheck(pkg.dir);
		resolved.set(pkg.name, target);
		continue;
	}
	setVersion(pkg.dir, target);
	const { ok, error } = publish(pkg.dir);
	if (ok) {
		console.log(`published ${pkg.name}@${target}`);
		resolved.set(pkg.name, target);
	} else failures.push({ name: pkg.name, version: target, error });
}

if (dryRun) for (const restore of restores) restore();

console.log(`\n${dryRun ? "Dry run" : "Publish"} decisions:`);
for (const { name, decision } of summary) console.log(`  ${name}: ${decision}`);

if (failures.length > 0) {
	console.error("\nPublish failures:");
	for (const f of failures)
		console.error(`  ${f.name}@${f.version}: ${f.error}`);
	process.exit(1);
}
