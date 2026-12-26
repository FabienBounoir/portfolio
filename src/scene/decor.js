// Tout ce qui ne bouge pas : la pièce, l'atelier, la salle, et le coin de Montpellier autour.
import * as THREE from 'three';
import { souffler, PI, C, hasard, mat, mt, lueur, metal, laque, piece, boite, bloc, tube, boule, tour, cable, profil, extruder, groupe, tourner, feuillage, figerSurPlace } from './outils.js';

export const SOL = -0.55; // le niveau de la rue

/** Tracé de la voie : un rectangle arrondi autour de la pièce, décalé de `e`. */
export function voie(e = 0) {
  const a = 4.85 + e, b = 3.95 + e, r = 1.25 + e, p = new THREE.Path();
  p.moveTo(-a + r, b).lineTo(a - r, b).absarc(a - r, b - r, r, PI / 2, 0, true);
  p.lineTo(a, -b + r).absarc(a - r, -b + r, r, 0, -PI / 2, true);
  p.lineTo(-a + r, -b).absarc(-a + r, -b + r, r, -PI / 2, -PI, true);
  p.lineTo(-a, b - r).absarc(-a + r, b - r, r, PI, PI / 2, true);
  return p;
}
const suivi = (e, y, r, c) => piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(voie(e).getSpacedPoints(120).map((q) => new THREE.Vector3(q.x, y, q.y)), true), 260, r, 5, true), c);

/* ---------- dehors ---------- */

function rue() {
  const g = groupe(), rond = (w, d, r) => { const s = new THREE.Shape(), x = w / 2, y = d / 2; s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, PI / 2).lineTo(-x + r, y).absarc(-x + r, y - r, r, PI / 2, PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, PI, 1.5 * PI); return s; };
  const plaque = (w, d, r, h, y, c, z = 0) => { const m = extruder(rond(w, d, r), h - 0.04, c, 0.02, 2); m.rotation.x = -PI / 2; m.position.set(0, y + h / 2, z); return m; };
  g.add(plaque(12.9, 12.3, 1.1, 0.5, SOL - 0.9, mt('enduit', C.terre), -0.55), plaque(13, 12.4, 1.15, 0.4, SOL - 0.4, mt('gazon', '#8aa65c'), -0.55));
  g.add(plaque(8.1, 6.3, 0.35, 0.09, SOL, mt('dalles', '#d9cfbe')));
  // la voie : rails, traverses de béton noyées dans l'herbe
  const v = voie(), n = 96;
  for (let i = 0; i < n; i++) {
    const p = v.getPointAt(i / n), t = v.getTangentAt(i / n), b = bloc(0.44, 0.025, 0.09, mt('beton', '#c9c3b6'), p.x, SOL - 0.005, p.y);
    b.rotation.y = Math.atan2(t.x, t.y);
    g.add(b);
  }
  for (const e of [-0.13, 0.13]) g.add(suivi(e, SOL + 0.03, 0.018, metal('#aab0b8', 0.35)));
  // ligne aérienne : poteaux et fil de contact
  g.add(suivi(0, 0.34, 0.005, C.noir));
  for (const [x, z, a] of [[-2.6, 4.45, PI], [3.1, 4.45, PI], [5.35, 0.9, -PI / 2], [5.35, -1.6, -PI / 2], [1.8, -4.45, 0], [-1.8, -4.45, 0], [-5.35, 0.6, PI / 2]]) {
    const m = groupe(x, SOL, z, tube(0.026, 1.15, C.noir), tourner(tube(0.011, 0.56, C.noir, 0, 0.93, 0.27), PI / 2), tourner(tube(0.007, 0.5, C.noir, 0, 0.97, 0.2), 1.25), boule(0.032, C.noir, 0, 1.15, 0));
    m.children[1].position.set(0, 0.93, 0.27);
    m.rotation.y = a;
    g.add(m);
  }
  return g;
}

/** L'aqueduc Saint-Clément, « les Arceaux » : de grandes arches, et trois petites au-dessus de chacune. */
function aqueduc() {
  const L = 11.2, T = 5, w = L / T, s = profil([[-L / 2, 0], [L / 2, 0], [L / 2, 4.25], [-L / 2, 4.25]]);
  const arche = (x, l, y0, h) => { const p = new THREE.Path(); p.moveTo(x - l / 2, y0).lineTo(x - l / 2, y0 + h).absarc(x, y0 + h, l / 2, PI, 0, true).lineTo(x + l / 2, y0).lineTo(x - l / 2, y0); return p; };
  for (let i = 0; i < T; i++) {
    const x = -L / 2 + (i + 0.5) * w;
    s.holes.push(arche(x, w * 0.74, 0.002, 1.5));
    for (const k of [-1, 0, 1]) s.holes.push(arche(x + (k * w) / 3, w * 0.215, 2.78, 0.75));
  }
  const p = mt('pierre', C.pierre), g = groupe(0, SOL, -5.75, extruder(s, 0.52, p));
  g.add(bloc(L + 0.1, 0.1, 0.68, p, 0, 2.58, 0), bloc(L + 0.1, 0.12, 0.7, p, 0, 4.22, 0), bloc(L, 0.16, 0.42, p, 0, 4.34, 0));
  for (let i = 0; i <= T; i++) g.add(bloc(w * 0.3, 0.14, 0.72, p, -L / 2 + i * w + (i ? (i === T ? -w * 0.08 : 0) : w * 0.08), 0, 0), bloc(w * 0.27, 0.07, 0.62, p, -L / 2 + i * w + (i ? (i === T ? -w * 0.08 : 0) : w * 0.08), 1.46, 0));
  return g;
}

function jardin() {
  const g = groupe();
  const pin = (x, z, s) => {
    const a = groupe(x, SOL, z, cable([[0, 0, 0], [0.05, 0.6, 0.02], [-0.03, 1.25, 0], [0.02, 1.7, 0]], 0.06, mt('bois', '#7c5a3e'), 12), cable([[0, 1.2, 0], [0.2, 1.5, 0.05], [0.42, 1.72, 0.1]], 0.03, mt('bois', '#7c5a3e'), 8), cable([[0, 1.25, 0], [-0.2, 1.5, -0.05], [-0.38, 1.7, -0.1]], 0.03, mt('bois', '#7c5a3e'), 8));
    for (const [r, X, Y, Z] of [[0.6, 0, 1.85, 0], [0.42, 0.5, 1.8, 0.14], [0.42, -0.46, 1.78, -0.12], [0.36, 0.1, 1.82, -0.42], [0.36, -0.08, 1.8, 0.44]]) a.add(feuillage(r, X < 0 ? '#44753c' : C.pin, X, Y, Z, 1, 0.45, 1));
    a.scale.setScalar(s);
    return a;
  };
  const cypres = (x, z, s) => groupe(x, SOL, z, tube(0.04 * s, 0.25 * s, C.bois), feuillage(0.3 * s, C.cypres, 0, 1.12 * s, 0, 0.85, 3.4, 0.85));
  g.add(pin(5.55, -3.6, 1.15), pin(-5.7, -3.9, 1), cypres(5.9, -5.2, 0.9), cypres(-5.95, 4.3, 0.75), cypres(-5.5, 4.7, 0.55), cypres(5.95, 1.4, 0.7), cypres(6, 2, 0.5));
  // lavandes et lauriers-roses
  for (let i = 0; i < 26; i++) { const x = 5.75 + hasard() * 0.45, z = 3.1 + hasard() * 1.5; g.add(feuillage(0.075, '#6f7f55', x, SOL + 0.05, z, 1, 0.9, 1)); for (let k = 0; k < 3; k++) g.add(tube(0.012, 0.14, '#8a72c4', x + hasard() * 0.1 - 0.05, SOL + 0.1, z + hasard() * 0.1 - 0.05, 0.006, 5)); }
  for (const [x, z] of [[-5.9, 1.6], [-5.95, 2.2], [-5.85, -0.6]]) { g.add(feuillage(0.24, '#557a47', x, SOL + 0.2, z)); for (let k = 0; k < 9; k++) { const a = k * 2.4; g.add(boule(0.03, '#e88aa5', x + Math.cos(a) * 0.2, SOL + 0.26 + (k % 3) * 0.07, z + Math.sin(a) * 0.2)); } }
  // banc et réverbères
  g.add(groupe(5.8, SOL, -0.3, bloc(0.2, 0.03, 0.9, mt('bois', C.bois), 0, 0.2, 0), bloc(0.03, 0.17, 0.9, mt('bois', C.bois), 0.1, 0.26, 0), bloc(0.2, 0.2, 0.04, C.noir, 0, 0, -0.35), bloc(0.2, 0.2, 0.04, C.noir, 0, 0, 0.35)));
  for (const [x, z] of LAMPADAIRES) g.add(groupe(x, SOL, z, tour([[0.07, 0], [0.06, 0.08], [0.025, 0.14], [0.02, 1.3], [0.045, 1.36], [0.05, 1.42]], C.noir), tour([[0.09, 1.6], [0.1, 1.62], [0.03, 1.7], [0, 1.74]], C.noir)));
  return g;
}
export const LAMPADAIRES = [[4.15, 5.05], [-4.6, 5.05], [5.9, -2.3]];

function station() {
  const g = groupe(0.2, SOL, 4.72), v = mat('#bcd9e6', { transparent: true, opacity: 0.32, roughness: 0.1 });
  g.add(boite(4.3, 0.11, 0.78, mt('dalles', '#e4ddcf'), 0, 0, 0, 0.015), bloc(4.3, 0.004, 0.07, '#f3c12f', 0, 0.112, -0.33));
  for (const x of [-1.15, 0.35]) g.add(tube(0.024, 0.95, C.noir, x, 0.11, 0.2), tube(0.024, 0.95, C.noir, x, 0.11, -0.12));
  g.add(boite(1.9, 0.045, 0.66, C.bleu, -0.4, 1.06, 0.02, 0.015), bloc(1.94, 0.012, 0.7, C.blanc, -0.4, 1.05, 0.02));
  g.add(bloc(1.42, 0.62, 0.012, v, -0.4, 0.3, 0.21), bloc(0.012, 0.62, 0.3, v, -1.15, 0.3, 0.04));
  g.add(boite(0.85, 0.035, 0.2, mt('bois', C.boisClair), -0.6, 0.31, 0.08, 0.01), bloc(0.04, 0.2, 0.16, C.noir, -0.9, 0.11, 0.08), bloc(0.04, 0.2, 0.16, C.noir, -0.3, 0.11, 0.08));
  // distributeur, valideur, corbeille
  g.add(boite(0.22, 0.52, 0.18, C.orange, 1.35, 0.11, 0.05, 0.02), bloc(0.14, 0.1, 0.006, lueur('#9fd4ff', 0.8), 1.35, 0.44, 0.143), bloc(0.1, 0.03, 0.006, C.noir, 1.35, 0.34, 0.143), tube(0.07, 0.2, C.gris, -1.75, 0.11, 0.1, 0.08));
  // le mât du panneau lumineux
  g.add(tube(0.028, 1.22, C.noir, 0.95, 0.11, 0.1), boite(1.26, 0.42, 0.08, C.noir, 0.95, 1.18, 0.1, 0.02));
  return g;
}

/* ---------- la pièce ---------- */

function murs() {
  const g = groupe(), sol = mt('parquet', '#c98f58');
  g.add(boite(7.35, 0.2, 5.55, mt('beton', '#d8d2c6'), 0, -0.24, 0, 0.02), bloc(7.1, 0.04, 5.3, sol, 0, -0.04, 0));
  const z = -2.72, enduit = mt('enduit', C.mur), bleu = mt('enduit', C.mur2);
  const mur = profil([[-3.66, -0.2], [3.6, -0.2], [3.6, 3.1], [-3.66, 3.1]]);
  mur.holes.push(new THREE.Path([[0.59, 1.04], [2.51, 1.04], [2.51, 2.65], [0.59, 2.65]].map((p) => new THREE.Vector2(...p))));
  const m = extruder(mur, 0.16, enduit);
  m.position.z = z;
  g.add(m, bloc(0.16, 3.3, 5.5, bleu, -3.58, -0.2, 0.02));
  g.add(bloc(7.3, 0.05, 0.22, C.blanc, -0.03, 3.1, z), bloc(0.22, 0.05, 5.56, C.blanc, -3.58, 3.1, 0)); // couvertines
  g.add(boite(7.1, 0.13, 0.04, C.blanc, 0.05, 0, -2.62, 0.01), boite(0.04, 0.13, 5.35, C.blanc, -3.48, 0, 0.02, 0.01));
  // fenêtre, avec sa tablette et ses rideaux
  for (const x of [0.62, 1.55, 2.48]) g.add(boite(0.06, 1.62, 0.18, C.blanc, x, 1.04, z, 0.012));
  g.add(boite(1.93, 0.05, 0.14, C.blanc, 1.55, 1.85, z, 0.012), boite(2.05, 0.06, 0.36, mt('bois', C.boisClair), 1.55, 1, z + 0.07, 0.012), boite(1.93, 0.07, 0.18, C.blanc, 1.55, 2.61, z, 0.012));
  g.add(bloc(1.86, 1.54, 0.01, mat('#cfe8fb', { transparent: true, opacity: 0.14, roughness: 0.05 }), 1.55, 1.07, z));
  g.add(tourner(tube(0.018, 2.75, metal(C.or, 0.35), 1.55, 0, -2.52), 0, 0, PI / 2));
  g.children.at(-1).position.set(1.55, 2.8, -2.52);
  for (const [x, l] of [[0.36, 0.46], [2.74, 0.46]]) {
    const r = new THREE.PlaneGeometry(l, 2.05, 40, 10), p = r.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / l) * 2 * PI * 4.5) * (0.035 + (1 - (p.getY(i) + 1.02) / 2.05) * 0.018));
    r.computeVertexNormals();
    g.add(piece(r, Object.assign(mt('tissu', '#f0dfbd'), { side: THREE.DoubleSide }), x, 1.76, -2.52));
  }
  // plantes de la tablette
  for (const [x, c] of [[1.12, '#c9683f'], [2.05, C.blanc]]) { g.add(tour([[0, 0], [0.055, 0], [0.075, 0.12], [0.065, 0.12], [0.06, 0.1], [0, 0.1]], c, x, 1.06, -2.6)); for (let i = 0; i < 9; i++) g.add(tourner(boule(0.03, '#5c8f4d', x + Math.cos(i * 2.4) * 0.06, 1.22 + (i % 3) * 0.05, -2.6 + Math.sin(i * 2.4) * 0.05, 0.6, 2, 0.35), 0, i, 0.3)); }
  // guirlande au-dessus de la fenêtre et du bureau
  const f = (x) => 2.94 - 0.1 * Math.abs(Math.sin(x * 1.45));
  g.add(cable(Array.from({ length: 60 }, (_, i) => [-3.3 + i * 0.115, f(-3.3 + i * 0.115), -2.58]), 0.005, C.noir, 160));
  for (let i = 0; i < 23; i++) g.add(boule(0.026, lueur('#ffd58a', 1.6), -3.2 + i * 0.3, f(-3.2 + i * 0.3) - 0.035, -2.58));
  return g;
}

function bureau() {
  const g = groupe(-1.55, 0, -2.05), chene = mt('bois', C.boisClair), H = 0.85;
  g.add(boite(2.5, 0.06, 0.95, chene, 0, 0.79, 0, 0.015), boite(0.5, 0.7, 0.8, C.blanc, -0.92, 0.06, 0));
  for (const z of [-0.38, 0.38]) g.add(boite(0.05, 0.79, 0.05, C.noir, 1.14, 0, z, 0.008));
  g.add(bloc(0.04, 0.04, 0.76, C.noir, 1.14, 0.1, 0), bloc(1.75, 0.05, 0.03, C.noir, 0.25, 0.72, -0.4));
  for (let i = 0; i < 3; i++) g.add(boite(0.44, 0.205, 0.02, C.blanc, -0.92, 0.09 + i * 0.22, 0.41, 0.008), boite(0.13, 0.016, 0.025, metal(C.or), -0.92, 0.23 + i * 0.22, 0.428, 0.006));
  // sous-main, grand écran sur bras, barre lumineuse
  g.add(boite(1.35, 0.008, 0.46, mt('tissu', '#39424f'), -0.12, H, 0.17, 0.004));
  g.add(boite(1.42, 0.84, 0.045, C.noir, -0.15, 1.03, -0.26, 0.02), tube(0.03, 0.46, metal(), -0.15, H, -0.38), boite(0.3, 0.02, 0.2, metal(), -0.15, H, -0.34, 0.008), tourner(boite(0.7, 0.025, 0.04, C.noir, -0.15, 1.885, -0.24, 0.01), 0));
  // portable, avec sa Touch Bar
  const p = groupe(0.85, H, 0.06), clair = metal('#b9bec5', 0.4);
  p.rotation.y = -0.35;
  const capot = groupe(0, 0.02, -0.17, boite(0.56, 0.36, 0.014, clair, 0, 0, 0, 0.006), bloc(0.525, 0.325, 0.003, C.noir, 0, 0.02, 0.009));
  capot.rotation.x = -0.28;
  for (let i = 0; i < 9; i++) capot.add(bloc(0.05 + ((i * 7) % 5) * 0.055, 0.011, 0.002, lueur(['#8cc4f5', '#e0c284', '#5ec26a', '#d97757'][i % 4], 0.8), -0.2 + (i % 3) * 0.025 + ((i * 7) % 5) * 0.027, 0.295 - i * 0.028, 0.0115));
  p.add(boite(0.56, 0.02, 0.36, clair, 0, 0, 0, 0.008), boite(0.16, 0.003, 0.09, C.gris, 0, 0.019, 0.115, 0.002), capot);
  ['#d97757', '#d97757', '#ff9f0a', '#5ec26a'].forEach((c, i) => p.add(bloc(0.1, 0.005, 0.02, lueur(c, 1.2), -0.18 + i * 0.12, 0.02, -0.115)));
  const touches = (cx, cz, ry, nx, nz, pas, c, y) => { const k = groupe(cx, y, cz); k.rotation.y = ry; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) k.add(bloc(pas * 0.82, 0.009, pas * 0.82, (i === 0 && j === 0) || (i === nx - 1 && j === nz - 2) ? C.orange : c, (i - (nx - 1) / 2) * pas, 0, (j - (nz - 1) / 2) * pas)); return k; };
  p.add(touches(0, -0.025, 0, 14, 4, 0.033, C.noir, 0.018));
  g.add(p, boite(0.6, 0.018, 0.21, '#d6d9dd', -0.2, H + 0.008, 0.2, 0.008), touches(-0.2, 0.2, 0, 15, 5, 0.0385, C.blanc, H + 0.026));
  g.add(boule(0.05, C.blanc, 0.24, H + 0.008, 0.2, 0.7, 0.5, 1.1));
  // tasse, téléphone sur son socle, carnet, crayons, casque
  g.add(tour([[0, 0], [0.045, 0], [0.05, 0.01], [0.05, 0.11], [0.044, 0.11], [0.044, 0.02], [0, 0.02]], C.orange, -0.7, H, 0.3), tourner(piece(new THREE.TorusGeometry(0.03, 0.008, 8, 20), C.orange, -0.755, H + 0.058, 0.3), 0, 0), piece(new THREE.CircleGeometry(0.044, 24), '#3b2316', -0.7, H + 0.092, 0.3, -PI / 2));
  const tel = groupe(-1, H, 0.24, boite(0.11, 0.015, 0.1, metal(), 0, 0, 0, 0.006), tourner(groupe(0, 0.012, 0.01, boite(0.105, 0.215, 0.011, C.noir, 0, 0, 0, 0.01), bloc(0.093, 0.2, 0.002, lueur('#7db9e8', 0.75), 0, 0.0075, 0.006), bloc(0.06, 0.02, 0.002, C.blanc, 0, 0.12, 0.0075)), -0.35));
  tel.rotation.y = 0.35;
  g.add(tel, tourner(boite(0.17, 0.018, 0.24, '#841932', 0.52, H, 0.32, 0.005), 0, 0.3), tourner(tube(0.005, 0.18, C.or, 0.55, H, 0.3, 0.005, 8), PI / 2, 0, 0.5));
  g.children.at(-1).position.y = H + 0.024;
  g.add(tube(0.045, 0.11, C.noir, 0.42, H, -0.3));
  [[C.bleu, 0.02], [C.orange, -0.02], [C.anis, 0]].forEach(([c, d], i) => g.add(tourner(tube(0.006, 0.2, c, 0.42 + d, H + 0.02, -0.3 + (i - 1) * 0.015, 0.006, 6), (i - 1) * 0.15, 0, -d * 7)));
  g.add(tube(0.012, 0.28, metal(), -0.6 - 0.42, H, -0.36));
  // chaise de bureau
  const ch = groupe(-0.1, 0, 0.9), toile = mt('tissu', '#2f6f9f');
  ch.rotation.y = 0.5;
  ch.add(boite(0.54, 0.09, 0.52, toile, 0, 0.46, 0, 0.04), tourner(boite(0.5, 0.6, 0.07, toile, 0, 0.66, 0.27, 0.035), 0.1), tube(0.03, 0.38, metal(), 0, 0.09, 0), boite(0.05, 0.3, 0.03, C.noir, 0, 0.45, 0.31), tube(0.06, 0.05, C.noir, 0, 0.42, 0));
  for (const x of [-0.31, 0.31]) ch.add(boite(0.06, 0.03, 0.28, C.noir, x, 0.68, 0, 0.012), boite(0.03, 0.2, 0.04, C.noir, x, 0.49, 0.02, 0.01));
  for (let i = 0; i < 5; i++) { const a = i * 1.257, b = boite(0.3, 0.03, 0.045, C.noir, Math.cos(a) * 0.14, 0.06, Math.sin(a) * 0.14, 0.01); b.rotation.y = -a; ch.add(b, boule(0.034, C.noir, Math.cos(a) * 0.28, 0.034, Math.sin(a) * 0.28)); }
  g.add(ch);
  // câbles qui descendent derrière, multiprise
  g.add(cable([[-0.15, 0.95, -0.42], [0, 0.6, -0.46], [0.3, 0.3, -0.45], [0.55, 0.05, -0.42]], 0.008, C.noir), cable([[0.85, 0.86, -0.1], [0.8, 0.6, -0.45], [0.6, 0.25, -0.44], [0.6, 0.05, -0.42]], 0.008, C.blanc), boite(0.34, 0.04, 0.07, C.blanc, 0.62, 0.02, -0.42, 0.01));
  return g;
}

/** Étagère de la chatière : Milo grimpe là pour surveiller l'écran. */
function perchoir() {
  return groupe(-0.25, 1.42, -2.42, boite(0.62, 0.045, 0.4, mt('bois', C.boisClair), 0, 0, 0, 0.015), boite(0.54, 0.03, 0.32, mt('tissu', C.creme), 0, 0.04, 0, 0.015), bloc(0.025, 0.14, 0.28, C.noir, -0.2, -0.14, -0.05), bloc(0.025, 0.14, 0.28, C.noir, 0.2, -0.14, -0.05));
}

function etagere() {
  // les autres projets, rangés au mur de gauche
  const g = groupe(-3.31, 1.5, 1.2), b = mt('bois', C.boisClair), L = 1.9;
  g.add(boite(0.36, 0.045, L, b, 0, 0, 0, 0.01), boite(0.36, 0.045, L, b, 0, 0.62, 0, 0.01), boite(0.34, 0.62, 0.035, b, 0, 0.02, -L / 2 + 0.02, 0.01), boite(0.34, 0.62, 0.035, b, 0, 0.02, L / 2 - 0.02, 0.01));
  // cadeau Jingle Quest
  g.add(boite(0.2, 0.18, 0.2, laque(C.vert), 0, 0.045, 0.34), bloc(0.206, 0.184, 0.04, C.rouge, 0, 0.045, 0.34), bloc(0.04, 0.184, 0.206, C.rouge, 0, 0.045, 0.34));
  for (const s of [-1, 1]) g.add(tourner(piece(new THREE.TorusGeometry(0.035, 0.011, 8, 20), C.rouge, 0, 0.255, 0.34 + s * 0.035), 0, PI / 2, s * 0.5));
  // calendrier de l'Avent, au fond
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) g.add(boite(0.05, 0.1, 0.075, [C.rouge, C.vert, C.creme, C.or][(i + j) % 4], -0.05, 0.05 + j * 0.115, 0.56 + i * 0.085, 0.008));
  // livres, plante retombante, appareil photo
  let z = -0.86;
  for (const [h, e, c] of [[0.3, 0.05, C.bleu], [0.34, 0.06, C.orange], [0.28, 0.045, C.anis], [0.32, 0.07, C.blanc], [0.3, 0.05, '#841932'], [0.34, 0.05, C.noir], [0.27, 0.06, '#3f7d8c'], [0.31, 0.04, C.or]]) { g.add(boite(0.21, h, e, c, 0, 0.665, z + e / 2, 0.006), bloc(0.004, 0.05, e * 0.7, C.creme, 0.106, 0.665 + h * 0.68, z + e / 2)); z += e + 0.004; }
  g.add(tourner(boite(0.21, 0.28, 0.05, C.rouge, 0, 0.665, z + 0.07, 0.006), 0.22));
  g.add(tour([[0, 0], [0.08, 0], [0.11, 0.15], [0.1, 0.15], [0.09, 0.13], [0, 0.13]], '#c9683f', 0, 0.665, 0.62));
  for (let i = 0; i < 9; i++) { const a = -1.1 + i * 0.28, l = 0.22 + ((i * 5) % 4) * 0.13; for (let k = 0; k < 7; k++) { const u = k / 6; g.add(tourner(boule(0.032, k % 2 ? '#5c8f4d' : '#6fa35b', 0.03 + Math.cos(a) * (0.06 + 0.13 * Math.min(1, u * 1.8)), 0.84 + 0.05 * Math.sin(u * 3) - l * u * u, 0.62 + Math.sin(a) * (0.05 + 0.15 * Math.min(1, u * 1.8)), 1, 0.45, 0.8), 0, a, 0.5)); } }
  g.add(boite(0.1, 0.12, 0.19, C.noir, 0, 0.665, 0.18, 0.015), tourner(tube(0.045, 0.07, C.noir, 0.08, 0.725, 0.18), 0, 0, PI / 2), boite(0.09, 0.03, 0.08, C.noir, 0, 0.78, 0.18, 0.01));
  return g;
}

function salon() {
  const g = groupe(), pel = mt('tissu', C.peluche), cr = mt('tissu', C.creme), b = mt('bois', C.bois);
  // tapis à franges
  g.add(tube(1.05, 0.014, mt('tissu', '#e9d9b8'), -1.15, 0, 0.75, 1.05, 64), tube(0.8, 0.018, mt('tissu', '#c9683f'), -1.15, 0, 0.75, 0.8, 64), tube(0.74, 0.021, mt('tissu', '#efe2c6'), -1.15, 0, 0.75, 0.74, 64), tube(0.34, 0.024, mt('tissu', '#3f7d8c'), -1.15, 0, 0.75, 0.34, 48));
  // fauteuil sous le plaid gris
  const f = groupe(-2.88, 0, 0.62);
  f.add(boite(0.85, 0.26, 0.95, mt('tissu', '#d7c6a3'), 0, 0.16, 0, 0.08), boite(0.26, 0.72, 0.95, mt('tissu', '#d7c6a3'), -0.36, 0.2, 0, 0.1), boite(0.7, 0.13, 0.7, pel, 0.06, 0.4, 0, 0.06), boite(0.3, 0.5, 0.64, pel, -0.35, 0.45, 0, 0.1), boite(0.05, 0.36, 0.6, pel, 0.43, 0.14, 0, 0.024));
  for (const s of [-1, 1]) { f.add(boite(0.8, 0.44, 0.18, mt('tissu', '#d7c6a3'), 0.03, 0.18, s * 0.44, 0.08)); for (const x of [-0.32, 0.34]) f.add(tube(0.02, 0.17, b, x, 0, s * 0.38, 0.03, 10)); }
  g.add(f);
  // le panier de Milo, en haut de son poteau à griffer
  const p = groupe(-1.95, 0, 2.02);
  p.add(boite(0.62, 0.05, 0.62, cr, 0, 0, 0, 0.02));
  for (let i = 0; i < 17; i++) p.add(piece(new THREE.TorusGeometry(0.062, 0.013, 6, 18), '#c9a877', 0, 0.06 + i * 0.0215, 0, PI / 2));
  p.add(tube(0.3, 0.03, cr, 0, 0.42, 0, 0.36), tube(0.36, 0.03, cr, 0, 0.45, 0, 0.36), piece(new THREE.TorusGeometry(0.37, 0.078, 14, 48), cr, 0, 0.53, 0, PI / 2), boule(0.035, C.rouge, 0.42, 0.24, 0.12), cable([[0.36, 0.5, 0.12], [0.42, 0.4, 0.12], [0.42, 0.26, 0.12]], 0.004, C.blanc, 8));
  g.add(p);
  // litière connectée
  const l = groupe(-3.02, 0, 2.1);
  l.rotation.y = 0.9;
  l.add(boite(0.64, 0.24, 0.6, C.blanc, 0, 0.02, 0, 0.07), boule(0.34, laque(C.blanc), 0, 0.47, 0), tourner(tube(0.215, 0.03, C.gris, 0, 0.4, 0.3), PI / 2), tourner(tube(0.195, 0.034, '#39424f', 0, 0.4, 0.3), PI / 2));
  l.children[2].position.set(0, 0.45, 0.315);
  l.children[3].position.set(0, 0.45, 0.33);
  g.add(l, tourner(piece(new THREE.TorusGeometry(0.05, 0.02, 8, 20), C.rouge, 0.1, 0.02, 0.9), PI / 2)); // jouet
  g.add(groupe(-3.05, 0, -1.15, tour([[0, 0], [0.09, 0], [0.12, 0.05], [0.1, 0.05], [0.09, 0.02], [0, 0.02]], C.bleu, 0, 0, 0.18), tour([[0, 0], [0.09, 0], [0.12, 0.05], [0.1, 0.05], [0.09, 0.02], [0, 0.02]], C.orange, 0, 0, -0.1), tube(0.092, 0.01, '#8a5a34', 0, 0.022, -0.1)));
  return g;
}

/** Disque de musculation, tourné sur un tour : moyeu, voile creux, jante. Axe selon x. */
export const disque = (r, e, c, x) => tourner(tour([[0.028, -e / 2], [r * 0.3, -e / 2], [r * 0.36, -e * 0.25], [r * 0.76, -e * 0.25], [r * 0.82, -e / 2], [r - 0.012, -e / 2], [r, -e / 2 + 0.012], [r, e / 2 - 0.012], [r - 0.012, e / 2], [r * 0.82, e / 2], [r * 0.76, e * 0.25], [r * 0.36, e * 0.25], [r * 0.3, e / 2], [0.028, e / 2]], c, x, 0, 0, 40), 0, 0, PI / 2);

function salle() {
  const g = groupe(2.35, 0, -1.65), fer = mat('#23262c', { roughness: 0.5, metalness: 0.4 });
  g.add(boite(2.15, 0.03, 1.6, mt('gomme', C.caoutchouc), 0, 0, 0, 0.01));
  for (const x of [-0.55, 0.55]) {
    for (const z of [-0.5, 0.35]) { g.add(boite(0.07, 1.98, 0.07, fer, x, 0.03, z, 0.008)); for (let i = 0; i < 22; i++) g.add(tourner(tube(0.0085, 0.073, C.gris, 0, 0, 0, 0.0085, 8), PI / 2)), g.children.at(-1).position.set(x, 0.25 + i * 0.075, z); }
    g.add(boite(0.07, 0.07, 0.93, fer, x, 1.94, -0.075, 0.008), boite(0.06, 0.045, 0.78, laque(C.or), x, 0.55, -0.075, 0.01), boite(0.07, 0.07, 0.93, fer, x, 0.03, -0.075, 0.008));
    g.add(boite(0.05, 0.1, 0.16, C.or, x, 1.23, 0.42, 0.01), boite(0.05, 0.12, 0.03, C.or, x, 1.28, 0.5, 0.01)); // crochets
  }
  g.add(boite(1.03, 0.16, 0.05, fer, 0, 1.88, 0.35, 0.01), tourner(tube(0.018, 1.1, metal()), 0, 0, PI / 2));
  g.children.at(-1).position.set(0, 1.97, -0.5);
  // râtelier d'haltères
  const h = groupe(1.0, 0, 0.72);
  h.rotation.y = -0.25;
  const haltere = (x, y, z, r, c) => { const k = groupe(x, y, z, tourner(tube(0.013, 0.16, metal()), PI / 2)); k.children[0].position.set(0, 0, 0); for (const s of [-1, 1]) k.add(tourner(tube(r, 0.06, c, 0, 0, 0, r, 6), PI / 2)), k.children.at(-1).position.set(0, 0, s * 0.08); return k; };
  g.add(haltere(-0.95, 0.09, 0.62, 0.055, C.noir), haltere(-0.8, 0.09, 0.66, 0.055, C.noir));
  // kettlebells, disques appuyés, gourde, serviette
  for (const [x, z, s, c] of [[0.93, 0.5, 1, C.orange], [0.92, 0.22, 0.8, C.anis]]) g.add(groupe(x, 0.03, z, boule(0.1 * s, laque(c), 0, 0.095 * s, 0), piece(new THREE.TorusGeometry(0.055 * s, 0.014 * s, 10, 24), metal(), 0, 0.2 * s, 0)));
  for (const [r, c, x, z, a] of [[0.25, C.noir, 0.9, -0.35, 0.16], [0.25, C.noir, 0.97, -0.35, 0.16], [0.18, C.or, 0.86, -0.02, 0.2]]) { const d = disque(r, 0.045, c, 0); d.position.set(x, r + 0.03, z); d.rotation.z += a; g.add(d); }
  g.add(tour([[0, 0], [0.035, 0], [0.038, 0.02], [0.038, 0.16], [0.02, 0.19], [0.02, 0.22], [0, 0.22]], laque(C.bleu), -0.88, 0.03, 0.3));
  // banc de développé, assise dorée comme l'app
  const b = groupe(0, 0, 0.18);
  b.add(boite(0.28, 0.07, 1.1, mat('#1d1f24', { roughness: 0.55 }), 0, 0.4, 0.05, 0.03), boite(0.06, 0.05, 1, fer, 0, 0.35, 0.05), boite(0.05, 0.34, 0.05, fer, 0, 0.03, 0.42), boite(0.05, 0.34, 0.05, fer, 0, 0.03, -0.32), boite(0.42, 0.045, 0.05, fer, 0, 0.03, 0.42), boite(0.42, 0.045, 0.05, fer, 0, 0.03, -0.32), bloc(0.285, 0.02, 0.04, C.or, 0, 0.42, 0.55));
  g.add(b);
  return g;
}

const pneu = (x, y, z) => { const p = groupe(x, y, z, piece(new THREE.TorusGeometry(0.13, 0.062, 14, 36), mat('#22252a', { roughness: 0.95 }), 0, 0, 0, PI / 2)); for (let i = 0; i < 22; i++) { const a = (i / 22) * 2 * PI, k = bloc(0.012, 0.075, 0.018, '#15171a', Math.cos(a) * 0.19, -0.0375, Math.sin(a) * 0.19); k.rotation.y = -a; p.add(k); } return p; };

function garage() {
  const g = groupe(2.15, 0, 1.35), or = laque(C.orange);
  g.add(boite(2.4, 0.02, 1.95, mt('beton', '#b4bac0'), 0, 0, 0.12, 0.006));
  for (const z of [1.04]) for (let i = 0; i < 17; i++) { const b = extruder(profil([[0, 0], [0.075, 0], [0.135, 0.07], [0.06, 0.07]]), 0.003, i % 2 ? C.noir : '#f3c12f'); b.rotation.x = -PI / 2; b.position.set(-1.17 + i * 0.136, 0.023, z + 0.035); g.add(b); }
  // les deux colonnes du pont
  for (const s of [-1, 1]) {
    const c = groupe(0.05, 0, s * 0.64);
    c.add(boite(0.5, 0.025, 0.24, C.noir, 0, 0.02, 0, 0.005), boite(0.2, 1.62, 0.12, or, 0, 0.04, s * 0.02, 0.015), bloc(0.06, 1.5, 0.02, C.noir, 0, 0.09, -s * 0.042), tourner(tube(0.02, 1.5, metal(), 0, 0.09, -s * 0.04), 0), boite(0.24, 0.05, 0.16, C.noir, 0, 1.66, s * 0.02, 0.01));
    if (s < 0) c.add(boite(0.13, 0.24, 0.09, C.gris, -0.17, 1, 0, 0.015), boule(0.018, lueur('#5ec26a', 1.4), -0.17, 1.18, 0.05), boule(0.022, C.rouge, -0.17, 1.08, 0.05));
    g.add(c);
  }
  // pneus empilés, servante d'atelier, cric, cône
  for (let i = 0; i < 4; i++) g.add(pneu(0.98, 0.085 + i * 0.125, 0.85));
  for (let i = 0; i < 2; i++) g.add(pneu(0.58, 0.085 + i * 0.125, 0.92));
  const s = groupe(1.0, 0, -0.72);
  s.rotation.y = -0.2;
  s.add(boite(0.44, 0.5, 0.28, laque(C.rouge), 0, 0.07, 0, 0.015), boite(0.46, 0.02, 0.3, C.noir, 0, 0.57, 0, 0.006));
  for (let i = 0; i < 4; i++) s.add(bloc(0.4, 0.1, 0.008, '#b8352b', 0, 0.09 + i * 0.118, 0.143), bloc(0.3, 0.012, 0.014, metal(), 0, 0.165 + i * 0.118, 0.15));
  for (const x of [-0.17, 0.17]) for (const z of [-0.1, 0.1]) s.add(tourner(tube(0.034, 0.025, C.noir, x, 0.02, z), PI / 2));
  s.add(tourner(tube(0.011, 0.24, metal(), -0.04, 0.59, 0.03, 0.011, 8), PI / 2, 0, 0.7), boite(0.12, 0.07, 0.09, C.bleu, 0.12, 0.59, -0.03, 0.01));
  s.children.at(-2).position.y = 0.602;
  g.add(s, tour([[0.09, 0], [0.09, 0.012], [0.055, 0.015], [0.014, 0.21], [0, 0.21]], C.orange, -0.95, 0.02, 0.92), tour([[0.046, 0.065], [0.034, 0.12]], C.blanc, -0.95, 0.022, 0.92));
  return g;
}

export const tonneau = (x, y, z, s) => { const r = groupe(x, y, z, tourner(piece(new THREE.TorusGeometry(0.118, 0.045, 14, 36), mat('#1d2024', { roughness: 0.95 })), 0), tourner(tube(0.1, 0.07, metal('#d5d9de', 0.3)), PI / 2)); r.children[1].position.set(0, 0, 0); for (let i = 0; i < 5; i++) { const a = (i / 5) * 2 * PI; r.add(tourner(tube(0.026, 0.074, C.noir, 0, 0, 0, 0.026, 10), PI / 2)); r.children.at(-1).position.set(Math.cos(a) * 0.058, Math.sin(a) * 0.058, 0); } r.add(tourner(tube(0.018, 0.082, C.gris), PI / 2)); r.children.at(-1).position.set(0, 0, 0); return r; };

/** Petite citadine : profil découpé, puis épaissi. */
export function voiture() {
  const g = groupe(2.2, 0.1, 1.35), c = laque('#3f8fcf'), v = mat('#131c28', { roughness: 0.08, metalness: 0.3 });
  const s = new THREE.Shape();
  s.moveTo(-0.74, 0.17).lineTo(-0.655, 0.12).absarc(-0.47, 0.12, 0.165, PI, 0, true).lineTo(0.305, 0.12).absarc(0.47, 0.12, 0.165, PI, 0, true).lineTo(0.73, 0.13);
  s.quadraticCurveTo(0.79, 0.2, 0.765, 0.31).quadraticCurveTo(0.72, 0.38, 0.4, 0.42).lineTo(-0.7, 0.44).quadraticCurveTo(-0.78, 0.4, -0.77, 0.28).lineTo(-0.74, 0.17);
  g.add(extruder(s, 0.6, c, 0.035, 5));
  g.add(extruder(profil([[-0.68, 0.42], [0.36, 0.42], [0.1, 0.67], [-0.52, 0.68]]), 0.5, v, 0.03, 4));
  g.add(extruder(profil([[-0.55, 0.672], [0.11, 0.662], [0.07, 0.705], [-0.5, 0.715]]), 0.5, c, 0.02, 4));
  for (const z of [-1, 1]) {
    for (const [a, b] of [[[-0.7, 0.43], [-0.53, 0.69]], [[-0.16, 0.42], [-0.17, 0.7]], [[0.39, 0.42], [0.11, 0.68]]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = bloc(0.035, l, 0.02, c, 0, 0, 0); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z * 0.278); m.rotation.z = Math.atan2(a[0] - b[0], b[1] - a[1]); g.add(m); }
    g.add(bloc(0.004, 0.24, 0.004, '#1f4f78', -0.16, 0.16, z * 0.336), bloc(0.08, 0.014, 0.012, metal(), -0.08, 0.36, z * 0.34), bloc(0.08, 0.014, 0.012, metal(), -0.44, 0.36, z * 0.34), boite(0.06, 0.05, 0.05, c, 0.27, 0.44, z * 0.35, 0.015), bloc(0.78, 0.03, 0.01, C.noir, 0, 0.115, z * 0.334));
    g.add(boule(0.055, lueur('#fff3cf', 0.9), 0.735, 0.31, z * 0.235, 0.6, 0.7, 1.1), bloc(0.02, 0.1, 0.07, lueur('#e23b32', 0.8), -0.785, 0.32, z * 0.25));
    for (const x of [-0.47, 0.47]) g.add(tonneau(x, 0.12, z * 0.285, z));
    g.add(boite(0.34, 0.035, 0.05, C.noir, -0.28, 0.05, z * 0.36, 0.01), boite(0.34, 0.035, 0.05, C.noir, 0.16, 0.05, z * 0.36, 0.01), boite(0.12, 0.07, 0.24, C.noir, 0, 0.03, z * 0.48, 0.01)); // bras du pont
  }
  g.add(bloc(0.02, 0.06, 0.34, C.noir, 0.79, 0.2, 0), bloc(0.02, 0.05, 0.2, C.blanc, -0.8, 0.22, 0), bloc(0.022, 0.05, 0.03, C.bleu, -0.8, 0.22, 0.09), bloc(0.02, 0.05, 0.2, C.blanc, 0.8, 0.2, 0));
  return figerSurPlace(g);
}

export async function decor() {
  const g = groupe();
  for (const partie of [rue, aqueduc, jardin, station, murs, bureau, perchoir, etagere, salon, salle, garage]) { g.add(partie()); await souffler(); }
  return g;
}
