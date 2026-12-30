import { copyFileSync, existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = join(rootDir, 'node_modules', '@duckdb', 'duckdb-wasm', 'dist');
const targetDir = join(rootDir, 'public', 'duckdb');

const ASSETS = [
  'duckdb-mvp.wasm',
  'duckdb-browser-mvp.worker.js',
  'duckdb-eh.wasm',
  'duckdb-browser-eh.worker.js',
];

if (!existsSync(sourceDir)) {
  console.warn('[copy-duckdb-assets] @duckdb/duckdb-wasm dist not found; skipping.');
  process.exit(0);
}

mkdirSync(targetDir, { recursive: true });

let copied = 0;
for (const fileName of ASSETS) {
  const src = join(sourceDir, fileName);
  const dst = join(targetDir, fileName);
  if (!existsSync(src)) {
    throw new Error(`[copy-duckdb-assets] Missing expected asset: ${src}`);
  }
  const srcStat = statSync(src);
  if (existsSync(dst)) {
    const dstStat = statSync(dst);
    if (dstStat.size === srcStat.size && dstStat.mtimeMs >= srcStat.mtimeMs) {
      continue;
    }
  }
  copyFileSync(src, dst);
  copied += 1;
}

console.log(`[copy-duckdb-assets] Ready in public/duckdb/ (${copied} copied, ${ASSETS.length - copied} up-to-date).`);
