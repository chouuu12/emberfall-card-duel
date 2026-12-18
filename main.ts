// Emberfall hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ — plain HTML, CSS and
// ES modules that play offline in desktop Chrome. This program's only
// job is to hand it in: copy game/ and screenshots/ beside this file
// into the output directory (/output in the grader, MAKEFUN_OUTPUT_DIR
// locally) and write dossier.json there with the kit's vendored
// buildDossier, byte for byte as the gate rebuilds it.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Local play:   node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps: dossier text budget, at most four screenshots of at
// most 256 KiB each, and the game/ file-count and size ceilings.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyHandInFolders(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsDir = join(repoRoot, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
}

function writeDossier(): void {
  try {
    const dossier = buildDossier(outputDir, gateCaps);
    writeFileSync(join(outputDir, 'dossier.json'), dossier);
    console.log(`Emberfall handed in: dossier.json (${dossier.length} bytes) in ${outputDir}`);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`Dossier refused: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

copyHandInFolders();
writeDossier();
