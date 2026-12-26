// Refait les images tirées de la scène. `npm run dev`, puis : node outils/rendre.mjs [port] [début du nom]
// Demande Chrome, ffmpeg, et playwright-core (npm i --no-save playwright-core).
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = `http://localhost:${process.argv[2] ?? 5173}/portfolio/outils/`, tmp = mkdtempSync(join(tmpdir(), 'rendus-')), img = new URL('../public/img/', import.meta.url).pathname;
const VUES = {
  'ile-jour': 'plan=14.6,10.6,17,0.1,0.35,-0.6&milo=tapis&fov=30', 'ile-nuit': 'plan=14.6,10.6,17,0.1,0.35,-0.6&milo=tapis&fov=30&nuit=1',
  tamtrambus: 'plan=0,2.2,2.6,-1.15,1.5,-2.2&milo=tamtrambus&fov=34&nuit=1', muscouns: 'plan=1.85,2.4,0.62,1.72,0.8,-1.2&milo=muscouns&fov=58&nuit=0.55',
  moi: 'plan=1.9,2.1,4.6,-1.5,0.85,-0.3&milo=tapis&fov=32&nuit=0.8',
  liftmaster: 'plan=4.7,2.7,7.2,1.6,0.75,1.3&milo=liftmaster&fov=30', autres: 'plan=1.7,2.3,3.2,-3.2,1.35,0.85&milo=projets&fov=34&nuit=0.35', contact: 'plan=-0.6,1.25,4.6,-1.95,0.62,2.02&milo=panier&fov=30&nuit=0.7',
};
const webp = (de, vers, l) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', de, '-vf', `scale=${l}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '84', join(img, vers)]);
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--use-angle=metal', '--enable-gpu'] });
const filtre = process.argv[3] ?? '';
async function prendre(url, sortie, width, height, omitBackground = true) {
  const p = await b.newPage({ viewport: { width, height } });
  await p.goto(base + url);
  await p.waitForFunction(() => document.title.startsWith('ok'), null, { timeout: 25000 });
  await p.screenshot({ path: join(tmp, sortie), omitBackground });
  await p.close();
}
// deux à la fois : au-delà, la carte graphique cale
const taches = [
  // l'image d'attente du bureau et de l'accueil : même caméra que `ACCUEIL` dans bureau.js,
  // avec un champ plus haut pour que l'île tienne entière : 1500 px pour 138,9 % de la fenêtre
  ...[['jour', 0], ['nuit', 1]].map(([n, k]) => [`attente-${n}`, async () => { await prendre(`rendus.html?fond=transparent&plan=13.27,10.92,15.28,0,0.55,-0.4&fov=38.2&nuit=${k}`, `attente-${n}.png`, 1920, 1500); webp(join(tmp, `attente-${n}.png`), `attente-${n}.webp`, 1920); }]),
  ...Object.entries(VUES).map(([n, q]) => [n, async () => { await prendre(`rendus.html?fond=transparent&${q}`, `${n}.png`, 1400, 1200); webp(join(tmp, `${n}.png`), `${n}-1400.webp`, 1400); webp(join(tmp, `${n}.png`), `${n}-800.webp`, 800); }]),
  ['milo-marche', async () => { await prendre('marche.html', 'marche.png', 3456, 1920); webp(join(tmp, 'marche.png'), 'milo-marche.webp', 3456); }],
  ['partage', async () => { await prendre('rendus.html?plan=14,9.6,16.2,0,0.5,-0.6&milo=tapis&fov=25', 'partage.png', 1200, 630, false); execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(tmp, 'partage.png'), '-q:v', '3', join(img, 'partage.jpg')]); }],
].filter(([n]) => n.startsWith(filtre));
await Promise.all([0, 1].map(async () => { while (taches.length) await taches.shift()[1](); }));
await b.close();
