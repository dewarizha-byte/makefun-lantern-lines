// Entry packer for best-game-01 (Node 22, standard library only).
//
// What it does, in plain terms:
//   1. Runs a hand-in guard BEFORE anything is copied: the entry must be
//      submittable or the run stops with a non-zero exit code.
//        - game/ exists and contains index.html;
//        - screenshots/ holds 3-4 .jpg files;
//        - each screenshot is at most 256 KiB and exactly 1280x720
//          (long side 1280, short side 720);
//        - a short summary of the finished dossier is printed.
//   2. Copies game/ and screenshots/ from beside this file to /output
//      (or the directory named by MAKEFUN_OUTPUT_DIR outside the grader's
//      container) and writes /output/dossier.json with the vendored
//      make.fun library — the summary the judge reads.
//
// Serve locally with `node serve.ts`, then open http://localhost:8080.
// Try the hand-in here:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// --- hand-in guard ----------------------------------------------------------

const problems: string[] = [];
const fail = (msg: string) => problems.push(msg);

// game/ must exist and open on index.html.
const gameDir = join(here, 'game');
if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
  fail('game/ directory is missing next to main.ts');
} else if (!existsSync(join(gameDir, 'index.html'))) {
  fail('game/index.html is missing — the entry has no page to open');
}

// screenshots/: 3-4 JPEGs, each <= 256 KiB and exactly 1280x720.
// The pixel dimensions are read straight from the JPEG's Start Of Frame
// marker: 0xFF then 0xC0-0xCF (minus a few non-frame markers), followed by
// a big-endian length, precision, height, width.
function jpegSize(bytes: Uint8Array): { w: number; h: number } | null {
  if (bytes.length < 9 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 <= bytes.length) {
    if (bytes[i] !== 0xff) { i++; continue; }
    const marker = bytes[i + 1];
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd9)) { i += 2; continue; }
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { h: (bytes[i + 5] << 8) | bytes[i + 6], w: (bytes[i + 7] << 8) | bytes[i + 8] };
    }
    i += 2 + segLen;
  }
  return null;
}

const SHOT_MIN = 3, SHOT_MAX = 4, SHOT_CAP = 256 * 1024;
const shotDir = join(here, 'screenshots');
let shotCount = 0;
if (!existsSync(shotDir) || !statSync(shotDir).isDirectory()) {
  fail('screenshots/ directory is missing next to main.ts');
} else {
  const shots = readdirSync(shotDir).filter((f) => f.toLowerCase().endsWith('.jpg')).sort();
  shotCount = shots.length;
  if (shots.length < SHOT_MIN || shots.length > SHOT_MAX) {
    fail(`screenshots/ must hold ${SHOT_MIN}-${SHOT_MAX} .jpg files, found ${shots.length}`);
  }
  for (const f of shots) {
    const path = join(shotDir, f);
    const bytes = statSync(path).size;
    if (bytes > SHOT_CAP) fail(`${f}: ${(bytes / 1024).toFixed(0)} KiB exceeds the 256 KiB cap`);
    const dims = jpegSize(new Uint8Array(readFileSync(path)));
    if (!dims) fail(`${f}: not a readable JPEG (cannot check dimensions)`);
    else if (Math.max(dims.w, dims.h) !== 1280 || Math.min(dims.w, dims.h) !== 720) {
      fail(`${f}: ${dims.w}x${dims.h}, expected 1280x720`);
    }
  }
}

if (problems.length > 0) {
  console.error('Hand-in guard failed:\n  - ' + problems.join('\n  - '));
  process.exit(1);
}

// --- pack -------------------------------------------------------------------

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shotDir)) cpSync(shotDir, join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const dossierText = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
}) as Uint8Array;
writeFileSync(join(out, 'dossier.json'), dossierText);

// --- summary ----------------------------------------------------------------

const dossier = JSON.parse(new TextDecoder().decode(dossierText));
const countFiles = (dir: string, acc = { files: 0, bytes: 0 }): { files: number; bytes: number } => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) countFiles(p, acc);
    else { acc.files++; acc.bytes += statSync(p).size; }
  }
  return acc;
};
const gameStats = countFiles(join(out, 'game'));
const shotBytes = readdirSync(join(out, 'screenshots')).reduce(
  (n, f) => n + statSync(join(out, 'screenshots', f)).size, 0);

console.log(`Dossier ${dossier.schema ?? 'makefun/dossier/v1'} written to ${join(out, 'dossier.json')}`);
console.log(`  game files:    ${gameStats.files} (${(gameStats.bytes / 1024).toFixed(0)} KiB)`);
console.log(`  screenshots:   ${dossier.screenshots?.length ?? shotCount} (${(shotBytes / 1024).toFixed(0)} KiB)`);
console.log(`  dossier bytes: ${dossierText.byteLength} / 163840 allowed`);
