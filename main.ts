// news-image-20261205 — copies the pre-rendered entry image to the output dir.
// "The World in One Day — Saturday 5 December 2026": 32 verified stories,
// hero: five tankers hit near the Strait of Hormuz as a U.S. F-16 goes down.
// Node 22 stdlib only; no network. Exits 1 with a clear error on any bad input.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message) {
  console.error(`error: ${message}`);
  process.exit(1);
}

function main() {
  const here = dirname(fileURLToPath(import.meta.url));
  const source = resolve(here, "entry.png");
  const outDir = process.env.MAKEFUN_OUTPUT_DIR
    ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
    : "/output";
  const dest = join(outDir, "entry.png");

  if (!existsSync(source)) {
    fail(`source image not found: ${source}`);
  }
  const bytes = readFileSync(source);
  const head = bytes.subarray(0, 8);
  if (!head.equals(PNG_MAGIC)) {
    fail(`source image is not a PNG: ${source}`);
  }
  if (bytes.length > 1048576) {
    fail(`source image exceeds 1 MiB: ${bytes.length} bytes`);
  }
  // PNG IHDR: width at bytes 16-19, height at bytes 20-23 (big-endian).
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== 1024 || height !== 1024) {
    fail(`source image must be 1024x1024, got ${width}x${height}`);
  }
  if (existsSync(outDir) && !statSync(outDir).isDirectory()) {
    fail(`output path is a file, not a directory: ${outDir}`);
  }
  if (existsSync(dest) && statSync(dest).isDirectory()) {
    fail(`output path is a directory: ${dest}`);
  }

  mkdirSync(outDir, { recursive: true });
  copyFileSync(source, dest);
  const copied = readFileSync(dest);
  if (!copied.equals(bytes)) {
    fail(`copied image differs from source: ${dest}`);
  }
  console.log(`wrote ${dest} (${copied.length} bytes, 1024x1024 PNG)`);
}

main();
