// Les livrées des trams de Montpellier, dessinées en code d'après les illustrations de TamTramBus.
// Un flanc de caisse fait 512 × 512 : bandeau en haut, vitres et portes, bas de caisse. L'avant est toujours à gauche.
const { PI, cos, sin } = Math;
const alea = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const en = (x, X, Y, s, a, f) => { x.save(); x.translate(X, Y); x.rotate(a); x.scale(s, s); f(); x.restore(); };

function hirondelle(x, X, Y, s, a) {
  en(x, X, Y, s, a, () => {
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -27);
    for (const m of [1, -1]) { // une aile et un brin de queue, puis leur reflet en revenant
      const c = (...p) => x.bezierCurveTo(...p.map((v, i) => (i % 2 ? v : v * m)));
      if (m > 0) { c(6, -23, 6, -17, 8, -13); c(24, -28, 46, -20, 60, 8); c(42, -5, 24, -3, 9, 5); c(7, 13, 6, 18, 8, 24); c(11, 35, 17, 44, 27, 55); c(14, 48, 4, 38, 0, 26); } else { c(4, 38, 14, 48, 27, 55); c(17, 44, 11, 35, 8, 24); c(6, 18, 7, 13, 9, 5); c(24, -3, 42, -5, 60, 8); c(46, -20, 24, -28, 8, -13); c(6, -17, 6, -23, 0, -27); }
    }
    x.fill();
  });
}
function fleur(x, X, Y, r, c, a) {
  x.fillStyle = c; x.beginPath();
  for (let k = 0; k < 5; k++) { const t = a + (k * 2 * PI) / 5, u = X + cos(t) * r * 0.56, v = Y + sin(t) * r * 0.56; x.moveTo(u + r * 0.42, v); x.arc(u, v, r * 0.42, 0, 7); }
  x.fill();
  x.fillStyle = '#f08200'; x.beginPath(); x.arc(X, Y, r * 0.25, 0, 7); x.fill();
}
/** Un semis de fleurs serrées ; il se raccorde sur 384 px de large et 332 de haut. */
function fleurs(x, l, h) {
  const p = 64, q = 55.4, C = ['#e3281c', '#fcd116', '#7ac52b'];
  x.fillStyle = '#f08a00'; x.fillRect(0, 0, l, h);
  for (let j = -1; j * q < h + q; j++) for (let i = -1; i * p < l + p; i++) fleur(x, (i + (((j % 2) + 2) % 2) / 2) * p, j * q, 36, C[(((i + (((j % 2) + 2) % 2) * 2) % 3) + 3) % 3], (((i % 3) + 3) % 3) + (((j % 6) + 6) % 6));
}

/* ---------- ligne 3 : les fonds marins, une couleur par caisse ---------- */

const MER = [['#1d2a86', '#1577d2'], ['#0a9fe6', '#12ab8f'], ['#0d7d62', '#9ccb1c'], ['#ffd21a', '#f9941e'], ['#f5571d', '#e2231a']];
const NUIT = '#2a1a52';
function corail(x, X, Y, h, c, r, a = -PI / 2, e = 9) {
  if (h < 9) return;
  const u = X + cos(a) * h, v = Y + sin(a) * h;
  x.strokeStyle = c; x.lineWidth = e; x.beginPath(); x.moveTo(X, Y); x.lineTo(u, v); x.stroke();
  for (const s of [-1, 1]) corail(x, u, v, h * (0.62 + r() * 0.14), c, r, a + s * (0.35 + r() * 0.35), e * 0.72);
}
function poisson(x, X, Y, s, a, c, d) {
  en(x, X, Y, s, a, () => {
    x.lineWidth = 5; x.strokeStyle = NUIT; x.fillStyle = c;
    x.beginPath(); x.moveTo(-46, 0); x.bezierCurveTo(-26, -34, 16, -32, 34, -5); x.lineTo(62, -26); x.quadraticCurveTo(52, 0, 62, 26); x.lineTo(34, 5); x.bezierCurveTo(16, 32, -26, 34, -46, 0); x.fill(); x.stroke();
    x.strokeStyle = d; x.lineWidth = 7; for (const k of [-10, 6, 21]) { x.beginPath(); x.moveTo(k, -19 + Math.abs(k) * 0.35); x.quadraticCurveTo(k + 8, 0, k, 19 - Math.abs(k) * 0.35); x.stroke(); }
    x.fillStyle = '#fff'; x.beginPath(); x.arc(-26, -5, 7, 0, 7); x.fill(); x.fillStyle = NUIT; x.beginPath(); x.arc(-27, -5, 3.5, 0, 7); x.fill();
  });
}
function etoile(x, X, Y, r, c, a) {
  x.fillStyle = c; x.strokeStyle = NUIT; x.lineWidth = 4; x.lineJoin = 'round'; x.beginPath();
  for (let k = 0; k < 10; k++) { const t = a + (k * PI) / 5, q = k % 2 ? r * 0.42 : r; x.lineTo(X + cos(t) * q, Y + sin(t) * q); }
  x.closePath(); x.fill(); x.stroke();
}
function tentacule(x, X, Y, l, c, d) {
  const f = () => { x.beginPath(); x.moveTo(X, Y); x.bezierCurveTo(X + l * 0.3, Y - 52, X + l * 0.5, Y + 44, X + l * 0.8, Y - 6); x.quadraticCurveTo(X + l * 0.95, Y - 32, X + l, Y - 8); x.stroke(); };
  x.lineCap = 'round'; x.strokeStyle = NUIT; x.lineWidth = 19; f(); x.strokeStyle = c; x.lineWidth = 12; f(); x.setLineDash([1, 14]); x.strokeStyle = d; x.lineWidth = 6; f(); x.setLineDash([]);
}
function mer(x, i) {
  const r = alea(71 + i * 97), g = x.createLinearGradient(0, 0, 512, 120), [a, b] = MER[i], vif = ['#ff3d2e', '#ffd21a', '#19c3b2', '#ff8ac0', '#d8f03a'].filter((_, k) => k !== [2, 2, 4, 1, 0][i]);
  g.addColorStop(0, a); g.addColorStop(1, b);
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  // en haut : un tentacule, une étoile, des petits poissons losanges
  tentacule(x, 150 + r() * 60, 48, 230, vif[0], vif[1]);
  etoile(x, 70 + r() * 30, 44, 34, vif[2], r() * 3); etoile(x, 462, 40, 26, vif[1], r() * 3);
  for (const X of [18, 130]) en(x, X, 24 + r() * 30, 1, 0.3, () => { x.fillStyle = '#7b2d8e'; x.beginPath(); x.moveTo(0, -15); x.lineTo(11, 0); x.lineTo(0, 13); x.lineTo(-11, 0); x.fill(); });
  // entre les vitres : des algues
  for (let X = 8; X < 512; X += 20) { x.strokeStyle = vif[Math.floor(r() * 4)]; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, 420); for (let Y = 400; Y > 96 + r() * 120; Y -= 26) x.lineTo(X + 9 * sin(Y / 17 + X), Y); x.stroke(); }
  // le récif
  x.fillStyle = NUIT; x.beginPath(); x.moveTo(0, 512); for (let X = 0; X <= 512; X += 32) x.quadraticCurveTo(X - 16, 330 + r() * 46, X, 372 + r() * 34); x.lineTo(512, 512); x.fill();
  for (let k = 0; k < 9; k++) corail(x, 24 + k * 58 + r() * 20, 478, 26 + r() * 12, vif[k % 4], r);
  for (const [X, s] of [[110, 1.05], [395, -1.2]]) { x.save(); x.translate(X, 0); x.scale(Math.sign(s), 1); poisson(x, 0, 388 + r() * 26, Math.abs(s), r() * 0.4 - 0.2, vif[s > 0 ? 1 : 0], vif[2]); x.restore(); }
  x.fillStyle = '#fff'; for (let k = 0; k < 26; k++) { x.beginPath(); x.arc(r() * 512, 318 + r() * 150, 2 + r() * 5, 0, 7); x.fill(); }
  x.fillStyle = '#f6b81c'; x.fillRect(0, 478, 512, 20); x.fillStyle = '#e2231a'; x.fillRect(0, 498, 512, 14);
}

/* ---------- ce que la rame utilise ---------- */

export const LIVREES = {
  1: {
    unis: () => '#005ca9',
    fond(x, i) {
      x.fillStyle = '#005ca9'; x.fillRect(0, 0, 512, 512);
      const r = alea(11 + i * 53);
      for (const [n, y, h] of [[3, 44, 14], [3, 396, 50]]) for (let k = 0; k < n; k++) hirondelle(x, 84 + k * 172 + (r() - 0.5) * 40, y + (r() - 0.5) * h, y > 99 ? 0.84 : 0.62, r() * 2 * PI);
    },
    motif(x) { x.fillStyle = '#005ca9'; x.fillRect(0, 0, 384, 332); hirondelle(x, 100, 90, 0.8, 0.7); hirondelle(x, 280, 240, 0.8, 4); },
  },
  2: { unis: () => '#f08a00', fond: (x) => fleurs(x, 512, 512), motif: (x) => fleurs(x, 384, 332.4) },
  3: { unis: (i) => (i === 0 || i === 4 ? NUIT : MER[i][1]), fond: mer },
};

/** Le flanc d'une caisse : la livrée, puis ses vitres et ses portes ; ou seulement ce qui s'éclaire la nuit. */
export function flanc(x, ligne, i, allume, or) {
  const portes = [[[26, 150], [336, 150]], [[40, 84]]], bout = i === 0 || i === 4, milieu = i === 2;
  if (allume) { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); } else if (or) { x.fillStyle = or; x.fillRect(0, 0, 512, 512); } else LIVREES[ligne].fond(x, i);
  const baie = (X, l, h, coupe) => {
    if (!allume) { x.fillStyle = '#33373c'; x.beginPath(); x.roundRect(X - 9, 91, l + 18, h + 18, 12); x.fill(); }
    const g = x.createLinearGradient(0, 100, 0, 100 + h);
    if (allume) { g.addColorStop(0, '#ffe2a6'); g.addColorStop(1, '#ffcf85'); } else { g.addColorStop(0, '#dbe7e7'); g.addColorStop(0.5, '#aebfc3'); g.addColorStop(1, '#8b9fa5'); }
    x.fillStyle = g;
    for (const k of coupe ? [0, 1] : [0]) { x.beginPath(); x.roundRect(X + k * (l / 2 + 4), 100, coupe ? l / 2 - 4 : l, h, 5); x.fill(); }
    if (h > 220) { x.fillStyle = allume ? '#000' : '#33373c'; x.fillRect(X, 296, l, 9); }
  };
  if (milieu) { baie(24, 224, 196, true); baie(264, 224, 196, true); } else {
    for (const [X, l] of portes[+bout]) baie(X, l, 350, !bout);
    if (bout) baie(148, 338, 196, true); else baie(200, 112, 196);
  }
}
