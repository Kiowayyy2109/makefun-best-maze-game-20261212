// The Batik Labyrinth — hand-in program (Node 22, standard library only).
// The game itself is the static site under game/ (index.html plus ES modules,
// no library, no network request). This program copies game/ and
// screenshots/ beside it into /output — or MAKEFUN_OUTPUT_DIR outside the
// grader — and writes /output/dossier.json with the kit's vendored
// buildDossier, the summary the judge reads. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play the game locally with `node serve.ts` (http://localhost:8080).

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Screenshot guard: the gate wants 3–4 PNG/JPEG frames of at most 256 KiB,
// the first by name the cover. Refuse early with a readable reason instead
// of handing the judge a dossier with missing or oversized frames.
const shotDir = join(here, 'screenshots');
const shots = existsSync(shotDir)
  ? readdirSync(shotDir).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  console.error('main.ts: screenshots/ holds ' + shots.length + ' images, the gate wants 3 or 4');
  process.exit(1);
}
for (const name of shots) {
  const bytes = statSync(join(shotDir, name)).size;
  if (bytes > 262144) {
    console.error('main.ts: screenshots/' + name + ' is ' + bytes + ' bytes, over the 256 KiB cap');
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps mirror the scorer's: dossier text budget, at most 4 screenshots of
// 256 KiB, and game/ inside its file-count, byte and path limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written to ' + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: ' + err.message);
  process.exitCode = 1;
}
