// Moonwell Garden's hand-in program.
// Copies the browser game and its four screenshots into the entry directory, then writes
// dossier.json with the kit's buildDossier. MAKEFUN_OUTPUT_DIR stands in for /output locally.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repositoryRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameSource = join(repositoryRoot, 'game');
const screenshotsSource = join(repositoryRoot, 'screenshots');

if (!existsSync(join(gameSource, 'index.html'))) {
  throw new Error(`main.ts: game/index.html is missing under ${repositoryRoot}`);
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// A clean hand-in: never let files from an earlier run remain beside this one.
mkdirSync(outputDirectory, { recursive: true });
rmSync(join(outputDirectory, 'game'), { recursive: true, force: true });
rmSync(join(outputDirectory, 'screenshots'), { recursive: true, force: true });
cpSync(gameSource, join(outputDirectory, 'game'), { recursive: true });
mkdirSync(join(outputDirectory, 'screenshots'), { recursive: true });
if (existsSync(screenshotsSource)) {
  cpSync(screenshotsSource, join(outputDirectory, 'screenshots'), { recursive: true });
}

const screenshotFiles = existsSync(screenshotsSource)
  ? readdirSync(screenshotsSource).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
  : [];
if (screenshotFiles.length < 3 || screenshotFiles.length > 4) {
  throw new Error(`main.ts: expected 3 or 4 screenshots, found ${screenshotFiles.length}`);
}
for (const name of screenshotFiles) {
  const bytes = statSync(join(screenshotsSource, name)).size;
  if (bytes > 262144) throw new Error(`main.ts: screenshots/${name} is ${bytes} bytes (max 262144)`);
}

const dossier = buildDossier(outputDirectory, caps);
writeFileSync(join(outputDirectory, 'dossier.json'), dossier);

console.log(`Moonwell Garden handed in to ${outputDirectory}`);
console.log(`game: ${readdirSync(gameSource).length} top-level entries`);
console.log(`screenshots: ${screenshotFiles.join(', ')}`);
console.log(`dossier.json: ${dossier.byteLength} bytes`);
