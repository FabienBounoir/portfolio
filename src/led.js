// Le panneau d'une station : les prochains passages à Comédie, en points lumineux. Sert à la page et à la scène.
const API = 'https://tamtrambus.bounsbot.com/v1/stops/S41133/departures';
export const passages = { statut: 'attente', liste: [] };

async function relever() {
  try {
    const r = await fetch(API, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(r.status);
    passages.liste = (await r.json()).departures.flatMap((d) => d.times.slice(0, 1).map((t) => ({ ligne: String(d.lineId), dest: String(d.headsign), t }))).filter((p) => Number.isFinite(p.t)).sort((a, b) => a.t - b.t);
    passages.statut = 'direct';
  } catch {
    if (!prochains(1).length) passages.statut = 'panne';
  }
}
export const prochains = (n) => passages.liste.filter((p) => p.t > Date.now() - 20000).slice(0, n);
export const minutes = (p) => Math.max(0, Math.round((p.t - Date.now()) / 60000));
/** Ce que dit le panneau : [ligne, destination, attente]. */
export function rangees(n) {
  const p = prochains(n);
  if (p.length) return p.map((x) => [x.ligne, x.dest, minutes(x) ? `${minutes(x)} min` : 'quai']);
  return passages.statut === 'attente' ? [['', 'Comédie', '']] : [['', passages.statut === 'panne' ? 'Horaires indisponibles' : 'Aucun passage prévu', '']];
}

let abonnes = 0, id;
export function suivreStation(apres = () => {}) {
  const tour = () => document.hidden || relever().then(apres);
  if (!abonnes++) { tour(); id = setInterval(tour, 30000); }
  return () => { if (!--abonnes) clearInterval(id); };
}

// Police 5 × 7 des afficheurs à points : cinq colonnes par caractère, de l'espace au « z ».
const GLYPHES = [
  '0000000000', '00005f0000', '0007000700', '147f147f14', '242a7f2a12', '2313086462', '3649562050', '0008070300', '001c224100', '0041221c00', '2a1c7f1c2a', '08083e0808', '0080703000', '0808080808', '0000606000', '2010080402',
  '3e5149453e', '00427f4000', '7249494946', '2141494d33', '1814127f10', '2745454539', '3c4a494931', '4121110907', '3649494936', '464949291e', '0000140000', '0040340000', '0008142241', '1414141414', '0041221408', '0201590906',
  '3e415d594e', '7c1211127c', '7f49494936', '3e41414122', '7f4141413e', '7f49494941', '7f09090901', '3e41415173', '7f0808087f', '00417f4100', '2040413f01', '7f08142241', '7f40404040', '7f021c027f', '7f0408107f', '3e4141413e',
  '7f09090906', '3e4151215e', '7f09192946', '2649494932', '03017f0103', '3f4040403f', '1f2040201f', '3f4038403f', '6314081463', '0304780403', '6159494d43', '007f414141', '0204081020', '004141417f', '0402010204', '4040404040',
  '0003070800', '2054547840', '7f28444438', '3844444428', '384444287f', '3854545418', '00087e0902', '18a4a49c78', '7f08040478', '00447d4000', '2040403d00', '7f10284400', '00417f4000', '7c04780478', '7c08040478', '3844444438',
  'fc18242418', '18242418fc', '7c08040408', '4854545424', '04043f4424', '3c4040207c', '1c2040201c', '3c4030403c', '4428102844', '4c9090907c', '4464544c44',
].map((h) => h.match(/../g).map((x) => parseInt(x, 16)));

/** Colonnes de points d'un texte. Les accents deviennent deux points au-dessus de la lettre. */
function colonnes(texte) {
  const out = [];
  for (const ch of texte.replace(/[’]/g, "'").normalize('NFC')) {
    const [base, accent] = ch.normalize('NFD'), g = GLYPHES[base.charCodeAt(0) - 32] ?? GLYPHES[31];
    let c = base === ' ' ? [0, 0] : g.slice(g.findIndex(Boolean), g.findLastIndex(Boolean) + 1);
    if (accent && base > 'Z') c = c.map((v, i) => v | (i === 2 ? 2 : i === 3 ? 1 : 0));
    out.push(...c, 0);
  }
  return out;
}

/** `col` : nombre de points en largeur. Chaque ligne : [numéro, texte, attente]. */
export function peindreLed(ctx, L, H, lignes, col = 156, allume = '#ffb300') {
  const pas = L / col, rang = Math.floor(H / pas), h = rang / Math.max(3, lignes.length), lit = new Set();
  const ecrire = (c, x, i, fin = col) => c.forEach((v, k) => { for (let b = 0; b < 8; b++) if ((v >> b) & 1 && x + k < fin) lit.add((Math.round(i * h + (h - 7) / 2) + b) * col + x + k); });
  lignes.forEach(([a, b, c], i) => {
    const q = colonnes(c), fin = col - 3 - q.length, x = a ? 15 : 4;
    while (b.includes(' ') && x + colonnes(b).length > fin - 3) b = b.slice(0, b.lastIndexOf(' ')).replace(/ (de|du|des|la|le|les)$/i, ''); // trop long : on enlève des mots entiers
    ecrire(colonnes(a), 4, i);
    ecrire(colonnes(b), x, i, fin - 3);
    ecrire(q, fin, i);
  });
  ctx.fillStyle = '#0c0b0a';
  ctx.fillRect(0, 0, L, H);
  for (const on of [false, true]) {
    ctx.fillStyle = on ? allume : '#241c14';
    ctx.beginPath();
    const r = pas * (on ? 0.46 : 0.28);
    for (let y = 0; y < rang; y++) for (let x = 0; x < col; x++) if (lit.has(y * col + x) === on) { const X = (x + 0.5) * pas, Y = (y + 0.5) * pas; ctx.moveTo(X + r, Y); ctx.arc(X, Y, r, 0, 7); }
    ctx.fill();
  }
}
