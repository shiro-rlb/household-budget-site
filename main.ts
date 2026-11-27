// Hand-in program for the "Everyday Budget" household budget site
// (Node 22, standard library only).
//
// The site itself is the static app/ folder beside this file: plain HTML,
// CSS and JavaScript that a browser opens at app/index.html with no build
// step and no network request. This program hands it in: it copies app/ and
// screenshots/ to the output directory and writes dossier.json there with
// the vendored make.fun library (vendor/makefun-frontend.ts, kept byte for
// byte as the kit ships it, because the scorer requires the dossier to be
// exactly what its own copy of that library writes).
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

if (!existsSync(join(here, 'app', 'index.html'))) {
  throw new Error('app/index.html is missing: the site must sit beside main.ts');
}
const shotDir = join(here, 'screenshots');
const shotCount = existsSync(shotDir) ? readdirSync(shotDir).filter((f) => /\.(png|jpe?g)$/i.test(f)).length : 0;
if (shotCount < 3) {
  throw new Error(`screenshots/ holds ${shotCount} image(s): the hand-in needs 3 or 4 real renders of the site`);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shotDir)) cpSync(shotDir, join(out, 'screenshots'), { recursive: true });

// The scorer's own caps, mirrored from the kit's gate: at most 4 screenshots
// of at most 256 KiB each; at most 993 files and 16 MiB under app/.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

console.log(`handed in: app/ (${readdirSync(join(out, 'app')).length} top-level entries), ${shotCount} screenshots, dossier.json`);
