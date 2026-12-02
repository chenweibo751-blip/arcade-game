// NOVA RUSH v3 — entrypoint: hands the game in.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with buildDossier from the kit library.
// The output directory itself is never removed or re-permissioned: only the
// entries inside it are cleared, one by one. Every path comes from
// import.meta.url, never from the working directory.
import { chmodSync, cpSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function clearContents(dir) {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

// The repo copy can be read-only (the grader mounts it that way), and cp
// preserves the source modes — so a second run could not clear the first
// run's read-only copy. Make the copied entries writable. This only ever
// touches entries INSIDE the output directory, never the directory itself.
function makeWritable(dir) {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (lstatSync(p).isDirectory()) {
      makeWritable(p);
    } else {
      chmodSync(p, 0o644);
    }
  }
}

function handIn() {
  clearContents(outDir);
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  makeWritable(join(outDir, 'game'));
  makeWritable(join(outDir, 'screenshots'));
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
}

handIn();
