/**
 * Generates every web icon from one source: the rat mark in `public/brand/rat.svg`.
 *
 * - src/app/icon.svg, public/favicon.svg, public/brand/icon.svg — rounded tile (tab icon, avatar)
 * - src/app/favicon.ico — 16/32/48 for browsers and crawlers that ignore SVG
 * - src/app/apple-icon.png — 180px, square and opaque (iOS applies its own corner mask)
 * - public/brand/icon-{192,512}.png, icon-maskable-512.png — web app manifest
 *
 * Share images are not made here; see `src/lib/og/cards.tsx`.
 *
 * Run: yarn brand:icons
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { BRAND_CREAM, BRAND_ORANGE } from "../src/lib/brand";

const ROOT = path.join(__dirname, "..");
const SIZE = 512;

const source = fs.readFileSync(path.join(ROOT, "public/brand/rat.svg"), "utf8");
const viewBox = source.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
const ratPath = source.match(/<path d="([^"]+)"/)?.[1];
if (!viewBox || !ratPath) throw new Error("Unexpected structure in public/brand/rat.svg");
const [ratW, ratH] = [Number(viewBox[1]), Number(viewBox[2])];

/** `coverage` is the mark's width as a share of the tile; `radius` the corner radius in px. */
function tile({ coverage, radius }: { coverage: number; radius: number }): string {
  const scale = (SIZE * coverage) / ratW;
  const x = (SIZE - ratW * scale) / 2;
  const y = (SIZE - ratH * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}">
  <rect width="${SIZE}" height="${SIZE}"${radius ? ` rx="${radius}"` : ""} fill="${BRAND_ORANGE}"/>
  <path transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(4)})" fill="${BRAND_CREAM}" d="${ratPath}"/>
</svg>
`;
}

const png = (svg: string, size: number) =>
  sharp(Buffer.from(svg), { density: 288 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

/** Minimal ICO container around PNG frames. */
function ico(frames: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6 + 16 * frames.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(frames.length, 4);
  let offset = header.length;
  frames.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(data.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...frames.map((f) => f.data)]);
}

function write(file: string, data: string | Buffer) {
  fs.writeFileSync(path.join(ROOT, file), data);
  console.log("Wrote", file);
}

async function main() {
  const rounded = tile({ coverage: 0.8, radius: 96 });
  const square = tile({ coverage: 0.68, radius: 0 });
  // Android crops maskable icons to a circle as small as 80% of the tile.
  const maskable = tile({ coverage: 0.56, radius: 0 });

  for (const file of ["src/app/icon.svg", "public/favicon.svg", "public/brand/icon.svg"]) write(file, rounded);

  const frames = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(rounded, size) })));
  write("src/app/favicon.ico", ico(frames));
  write("src/app/apple-icon.png", await sharp(await png(square, 180)).flatten({ background: BRAND_ORANGE }).png().toBuffer());
  write("public/brand/icon-192.png", await png(rounded, 192));
  write("public/brand/icon-512.png", await png(rounded, 512));
  write("public/brand/icon-maskable-512.png", await png(maskable, 512));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
