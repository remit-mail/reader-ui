// Renders the installable app's icon set from the SVG sources in
// packages/web-client/brand. The ground is #111318 in every source, and
// `background_color` in the manifest is the same value.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import sharp from "sharp";

const BRAND_DIR = "packages/web-client/brand";
const PUBLIC_DIR = "packages/web-client/public";

const LOGO = "logo.svg";
// iOS rounds the corners itself.
const SQUARE = "logo-square.svg";
// Android masks an adaptive icon to an arbitrary shape and guarantees only the
// central 80%, so this source keeps the e inside it.
const MASKABLE = "logo-maskable.svg";

const ICO_SIZES = [32, 16];

// The sources are 32 units wide, and an SVG unit is one pixel at 72 dpi. The
// density draws the vector at the target size, so nothing is resampled.
const render = (repoRoot, source, size) =>
	sharp(join(repoRoot, BRAND_DIR, source), { density: (72 * size) / 32 })
		.png({ compressionLevel: 9, palette: false })
		.toBuffer();

// An .ico is a directory of whole images: a 6-byte header, one 16-byte entry per
// size, then the image payloads. PNG payloads are read by every browser that has
// shipped this decade, so the entries are the PNGs above rather than BMPs.
const buildIco = (images) => {
	const header = Buffer.alloc(6);
	header.writeUInt16LE(0, 0);
	header.writeUInt16LE(1, 2);
	header.writeUInt16LE(images.length, 4);

	const directory = Buffer.alloc(16 * images.length);
	let offset = header.length + directory.length;
	images.forEach(({ size, data }, index) => {
		const entry = index * 16;
		directory.writeUInt8(size % 256, entry);
		directory.writeUInt8(size % 256, entry + 1);
		directory.writeUInt8(0, entry + 2);
		directory.writeUInt8(0, entry + 3);
		directory.writeUInt16LE(1, entry + 4);
		directory.writeUInt16LE(32, entry + 6);
		directory.writeUInt32LE(data.length, entry + 8);
		directory.writeUInt32LE(offset, entry + 12);
		offset += data.length;
	});

	return Buffer.concat([header, directory, ...images.map(({ data }) => data)]);
};

const write = async (repoRoot, relativePath, data) => {
	const target = join(repoRoot, relativePath);
	await mkdir(dirname(target), { recursive: true });
	await writeFile(target, data);
	console.log(`${relativePath}  ${(data.length / 1024).toFixed(1)} KiB`);
};

const repoRoot = process.argv[2] ?? process.cwd();

for (const [source, size, path] of [
	[LOGO, 192, "icons/icon-192.png"],
	[LOGO, 512, "icons/icon-512.png"],
	[SQUARE, 180, "apple-touch-icon.png"],
	[MASKABLE, 512, "icons/icon-maskable-512.png"],
]) {
	await write(
		repoRoot,
		`${PUBLIC_DIR}/${path}`,
		await render(repoRoot, source, size),
	);
}

const icoImages = [];
for (const size of ICO_SIZES) {
	icoImages.push({ size, data: await render(repoRoot, LOGO, size) });
}
await write(repoRoot, `${PUBLIC_DIR}/favicon.ico`, buildIco(icoImages));
