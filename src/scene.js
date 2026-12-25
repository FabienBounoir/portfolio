// La pièce : tout est modelé ici, en code. Aucun modèle ni texture importés.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dessiner } from './reseau.js';

const PI = Math.PI;
const C = {
  mur: '#f3f6f8', mur2: '#e3edf5', sol: '#c99a6b', dalle: '#f7f4ee', herbe: '#7fae5a', quai: '#d9d4ca', rail: '#8b929c',
  bois: '#b27a48', boisClair: '#dcb485', blanc: '#fbfbf9', noir: '#20242c', gris: '#8e97a3', acier: '#b9c1ca',
  bleu: '#005ca9', orange: '#ef7d00', anis: '#c8d400', or: '#e0c284', rouge: '#d8433b', vert: '#287431', pin: '#3f7a48', caoutchouc: '#343943',
};

/* ---------- petite boîte à outils ---------- */

const mats = new Map();
const mat = (c, o = {}) => {
  const k = c + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, ...o }));
  return mats.get(k);
};
const lueur = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });

function piece(geo, c, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Boîte aux bords doux, posée sur y (son dessous), centrée en x et z. */
const boite = (w, h, d, c, x = 0, y = 0, z = 0, r = 0.03) =>
  piece(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), c, x, y + h / 2, z);
const tube = (r, h, c, x = 0, y = 0, z = 0, r2 = r, n = 24) => piece(new THREE.CylinderGeometry(r2, r, h, n), c, x, y + h / 2, z);
const boule = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const m = piece(new THREE.SphereGeometry(r, 24, 16), c, x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
};
const groupe = (x, y, z, ...enfants) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (enfants.length) g.add(...enfants);
  return g;
};

/** Fusionne tout ce qui ne bouge pas, une pièce par matière : quelques appels de dessin au lieu de centaines. */
function figer(g) {
  g.updateMatrixWorld(true);
  const lots = new Map();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld);
    lots.set(o.material, [...(lots.get(o.material) ?? []), geo]);
    o.geometry.dispose();
  });
  const out = new THREE.Group();
  for (const [m, geos] of lots) {
    const f = new THREE.Mesh(mergeGeometries(geos), m);
    f.castShadow = !m.transparent;
    f.receiveShadow = true;
    out.add(f);
  }
  return out;
}

/** Écran allumé dont l'image est un canvas. `peindre(ctx, L, H, dt, t)` est rappelé à `hz` images par seconde. */
function ecran(w, h, px, hz, peindre) {
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = Math.round((px * h) / w);
  const ctx = cv.getContext('2d'), map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  let avant = -9;
  // `reel` avance toujours, même quand les mouvements sont coupés : l'heure et la carte restent justes.
  m.userData.anime = (t, _, reel = t) => {
    if (reel - avant < 1 / hz) return;
    peindre(ctx, cv.width, cv.height, Math.min(reel - avant, 1), t);
    avant = reel;
    map.needsUpdate = true;
  };
  return m;
}
const police = (px, poids = 700) => `${poids} ${px}px "Overpass Variable", sans-serif`;

/* ---------- décor ---------- */

function coque() {
  const g = groupe(0, 0, 0);
  // le terrain : la voie engazonnée fait le tour de la pièce
  g.add(boite(11.6, 0.4, 9.8, C.herbe, 0, -0.95, 0, 0.18), boite(7.7, 0.55, 5.9, C.quai, 0, -0.6, 0, 0.06));
  // plancher, en lames
  g.add(boite(7.3, 0.12, 5.5, C.dalle, 0, -0.12, 0, 0.02));
  for (let i = 0; i < 11; i++) g.add(boite(7, 0.02, 0.476, i % 3 ? (i % 3 === 1 ? '#c4935f' : '#cfa274') : C.sol, 0, 0, -2.4 + i * 0.485, 0.008));
  // mur du fond, avec sa fenêtre, et mur de gauche
  const z = -2.72;
  const mur = new THREE.Shape([[-3.66, 0], [3.6, 0], [3.6, 3.1], [-3.66, 3.1]].map(([x, y]) => new THREE.Vector2(x, y)));
  mur.holes.push(new THREE.Path([[0.59, 1.04], [2.51, 1.04], [2.51, 2.65], [0.59, 2.65]].map(([x, y]) => new THREE.Vector2(x, y))));
  g.add(piece(new THREE.ExtrudeGeometry(mur, { depth: 0.16, bevelEnabled: false }), C.mur, 0, 0, z - 0.08));
  g.add(boite(0.16, 3.1, 5.6, C.mur2, -3.58, 0, 0));
  g.add(boite(7.1, 0.12, 0.05, C.blanc, 0.05, 0, -2.62, 0.01), boite(0.05, 0.12, 5.4, C.blanc, -3.48, 0, 0, 0.01));
  // menuiseries
  for (const x of [0.62, 1.55, 2.48]) g.add(boite(0.07, 1.62, 0.2, C.blanc, x, 1.04, z, 0.015));
  g.add(boite(2, 0.07, 0.34, C.blanc, 1.55, 1, z + 0.05, 0.015), boite(1.93, 0.07, 0.2, C.blanc, 1.55, 2.61, z, 0.015));
  // rails
  for (const e of [-0.13, 0.13]) {
    const p = voie(e), pts = p.getSpacedPoints(160).map((q) => new THREE.Vector3(q.x, -0.535, q.y));
    g.add(piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 320, 0.022, 5, true), C.rail, 0, 0, 0));
  }
  // station, pins parasols et cyprès
  g.add(boite(2.2, 0.1, 0.42, C.quai, -1.2, -0.55, 4.62, 0.03));
  g.add(tube(0.018, 0.75, C.noir, -2, -0.45, 4.7), tube(0.018, 0.75, C.noir, -0.7, -0.45, 4.7), boite(1.6, 0.04, 0.36, C.bleu, -1.35, 0.3, 4.64, 0.015));
  g.add(boite(0.7, 0.05, 0.12, C.boisClair, -1.35, -0.3, 4.7, 0.02), boite(0.05, 0.15, 0.1, C.noir, -1.6, -0.45, 4.7), boite(0.05, 0.15, 0.1, C.noir, -1.1, -0.45, 4.7));
  const pin = (x, zz, s) => {
    const a = groupe(x, -0.55, zz, tube(0.06, 1.1, C.bois, 0, 0, 0, 0.04, 8), boule(0.55, C.pin, 0, 1.2, 0, 1, 0.42, 1), boule(0.36, C.pin, 0.28, 1.36, 0.1, 1, 0.45, 1), boule(0.34, C.pin, -0.26, 1.34, -0.1, 1, 0.45, 1));
    a.scale.setScalar(s);
    return a;
  };
  const cypres = (x, zz, s) => boule(0.26 * s, '#356b42', x, -0.55 + 0.75 * s, zz, 1, 3, 1);
  g.add(pin(5.2, -4.3, 1.25), pin(-5.2, -4.2, 1.1), cypres(4.55, -4.5, 0.8), cypres(-5.3, 4.35, 0.8), cypres(-4.9, 4.5, 0.6));
  return g;
}

/** Tracé de la voie : un rectangle arrondi autour de la pièce, décalé de `e`. */
function voie(e = 0) {
  const a = 4.85 + e, b = 3.95 + e, r = 1.25 + e, p = new THREE.Path();
  p.moveTo(-a + r, b).lineTo(a - r, b).absarc(a - r, b - r, r, PI / 2, 0, true);
  p.lineTo(a, -b + r).absarc(a - r, -b + r, r, 0, -PI / 2, true);
  p.lineTo(-a + r, -b).absarc(-a + r, -b + r, r, -PI / 2, -PI, true);
  p.lineTo(-a, b - r).absarc(-a + r, b - r, r, PI, PI / 2, true);
  return p;
}

function bureau() {
  const g = groupe(-1.55, 0, -2.05);
  g.add(boite(2.5, 0.07, 0.95, C.boisClair, 0, 0.78, 0), boite(0.5, 0.7, 0.8, C.blanc, -0.92, 0.06, 0));
  for (const z of [-0.38, 0.38]) g.add(boite(0.07, 0.78, 0.07, C.noir, 1.14, 0, z, 0.01));
  for (let i = 0; i < 3; i++) g.add(boite(0.42, 0.2, 0.02, C.mur, -0.92, 0.1 + i * 0.22, 0.41, 0.01), boite(0.12, 0.02, 0.03, C.gris, -0.92, 0.19 + i * 0.22, 0.43, 0.008));
  // grand écran
  g.add(boite(1.42, 0.84, 0.05, C.noir, -0.15, 1.03, -0.26, 0.02), boite(0.08, 0.3, 0.05, C.acier, -0.15, 0.85, -0.3), boite(0.42, 0.02, 0.24, C.acier, -0.15, 0.85, -0.26));
  // portable, avec sa Touch Bar
  const p = groupe(0.85, 0.85, 0.08);
  p.rotation.y = -0.35;
  const capot = groupe(0, 0.02, -0.17, boite(0.56, 0.36, 0.018, C.acier, 0, 0, 0, 0.008), boite(0.52, 0.32, 0.004, '#16213f', 0, 0.02, 0.011, 0.002));
  capot.rotation.x = -0.28;
  p.add(boite(0.56, 0.022, 0.36, C.acier, 0, 0, 0, 0.01), boite(0.48, 0.006, 0.14, C.noir, 0, 0.02, -0.02, 0.003), boite(0.16, 0.004, 0.09, C.gris, 0, 0.02, 0.11, 0.002), capot);
  ['#d97757', '#d97757', '#ff9f0a', '#5ec26a'].forEach((c, i) => p.add(boite(0.1, 0.008, 0.024, lueur(c, 1.2), -0.18 + i * 0.12, 0.022, -0.115, 0.004)));
  g.add(p);
  // clavier, souris, tasse, téléphone, lampe
  g.add(boite(0.56, 0.02, 0.17, C.blanc, -0.2, 0.85, 0.2, 0.01), boite(0.07, 0.025, 0.11, C.blanc, 0.2, 0.85, 0.2, 0.012));
  g.add(tube(0.05, 0.11, C.orange, -0.72, 0.85, 0.25), boite(0.1, 0.012, 0.2, C.noir, -1, 0.85, 0.22, 0.006), boite(0.085, 0.004, 0.18, lueur('#8fc3ee', 0.7), -1, 0.862, 0.22, 0.002));
  g.add(tube(0.09, 0.02, C.anis, -1.05, 0.85, -0.22), tube(0.012, 0.5, C.anis, -1.05, 0.86, -0.22));
  g.add(piece(new THREE.ConeGeometry(0.13, 0.17, 24, 1, true), mat(C.anis, { side: THREE.DoubleSide }), -0.98, 1.38, -0.18, 0, 0, 0.35), boule(0.045, lueur('#ffe2a8', 2), -0.965, 1.34, -0.17));
  // chaise
  const ch = groupe(-0.1, 0, 0.85);
  ch.rotation.y = 0.45;
  ch.add(boite(0.52, 0.09, 0.5, C.bleu, 0, 0.46, 0, 0.04), boite(0.48, 0.55, 0.08, C.bleu, 0, 0.62, 0.25, 0.04), tube(0.03, 0.4, C.noir, 0, 0.08, 0));
  for (let i = 0; i < 5; i++) {
    const b = boite(0.3, 0.03, 0.05, C.noir, Math.cos(i * 1.257) * 0.14, 0.05, Math.sin(i * 1.257) * 0.14, 0.01);
    b.rotation.y = -i * 1.257;
    ch.add(b, boule(0.035, C.noir, Math.cos(i * 1.257) * 0.28, 0.035, Math.sin(i * 1.257) * 0.28));
  }
  return g.add(ch), g;
}

function etagere() {
  // les autres projets, rangés au mur de gauche
  const g = groupe(-3.32, 1.5, 1.35);
  g.add(boite(0.34, 0.05, 1.7, C.boisClair, 0, 0, 0, 0.015), boite(0.34, 0.05, 1.7, C.boisClair, 0, 0.62, 0, 0.015));
  // robot BounsBot
  const r = '#d9463b';
  g.add(boite(0.18, 0.08, 0.16, r, 0, 0.05, -0.55), boule(0.14, r, 0, 0.26, -0.55, 0.9, 0.85, 1.05), tube(0.008, 0.09, r, 0, 0.36, -0.55), boule(0.026, r, 0, 0.46, -0.55));
  for (const e of [-0.055, 0.055]) g.add(boule(0.042, C.blanc, 0.1, 0.27, -0.55 + e, 0.6, 1, 1), boule(0.02, C.noir, 0.124, 0.27, -0.55 + e, 0.6, 1, 1));
  // cartes de poker planning, en éventail
  ['#fae3ac', '#f6cf7c', '#ee7a2b'].forEach((c, i) => {
    const k = boite(0.015, 0.27, 0.18, c, 0.02 + i * 0.02, 0.05, -0.13 + i * 0.07, 0.007);
    k.rotation.x = (i - 1) * 0.22;
    g.add(k);
  });
  // cadeau Jingle Quest, livres
  g.add(boite(0.2, 0.18, 0.2, C.vert, 0, 0.05, 0.32), boite(0.21, 0.185, 0.045, C.rouge, 0, 0.05, 0.32, 0.01), boite(0.045, 0.185, 0.21, C.rouge, 0, 0.05, 0.32, 0.01));
  [[0.3, C.bleu], [0.34, C.orange], [0.28, C.anis], [0.32, C.blanc], [0.3, '#841932'], [0.34, C.noir]].forEach(([h, c], i) => g.add(boite(0.2, h, 0.055, c, 0, 0.67, -0.7 + i * 0.062, 0.01)));
  // plante
  g.add(tube(0.08, 0.13, C.blanc, 0, 0.67, 0.45, 0.1));
  for (let i = 0; i < 7; i++) g.add(boule(0.06, C.pin, Math.cos(i * 2.4) * 0.07, 0.86 + (i % 3) * 0.05, 0.45 + Math.sin(i * 2.4) * 0.09, 1, 1.5, 1));
  return g;
}

function salle() {
  // rack de musculation : la barre est animée à part
  const g = groupe(2.35, 0, -1.65);
  g.add(boite(2, 0.05, 1.5, C.caoutchouc, 0, 0.01, 0, 0.02));
  for (const x of [-0.55, 0.55]) {
    for (const z of [-0.5, 0.35]) g.add(boite(0.08, 1.95, 0.08, C.noir, x, 0.05, z, 0.012));
    g.add(boite(0.08, 0.08, 0.93, C.noir, x, 1.93, -0.075, 0.012), boite(0.07, 0.05, 0.75, C.or, x, 0.55, -0.075, 0.012));
  }
  g.add(boite(1.18, 0.08, 0.08, C.noir, 0, 1.93, -0.5, 0.012), tube(0.02, 1.1, C.acier, 0, 1.4, 0.35).rotateZ(PI / 2));
  // disques et haltère au sol
  g.add(tube(0.23, 0.05, C.noir, 0.88, 0.23, 0.2).rotateZ(PI / 2 - 0.18), tube(0.18, 0.05, C.or, 0.8, 0.18, 0.5).rotateZ(PI / 2 - 0.2));
  return g;
}

function barre() {
  const g = groupe(2.35, 1.2, -1.28);
  g.add(tube(0.018, 1.85, C.acier, 0, -0.925, 0).rotateZ(PI / 2));
  for (const s of [-1, 1]) [[0.27, C.noir, 0.7], [0.27, C.noir, 0.76], [0.2, C.or, 0.815]].forEach(([r, c, x]) => g.add(tube(r, 0.045, c, s * x, -0.0225, 0, r, 32).rotateZ(PI / 2)));
  return figerSurPlace(g);
}

function montre(reps) {
  // une grande Apple Watch sur son socle : elle compte les répétitions de la barre
  const g = groupe(1.02, 0, -0.62);
  g.rotation.y = 0.42;
  g.add(tube(0.16, 0.05, C.blanc, 0, 0, 0, 0.14), tube(0.022, 0.55, C.acier, 0, 0.05, 0));
  const t = groupe(0, 0.86, 0);
  t.rotation.x = -0.12;
  t.add(boite(0.42, 0.5, 0.11, C.noir, 0, -0.25, 0, 0.055), boite(0.3, 0.26, 0.05, C.or, 0, 0.2, -0.03, 0.025), boite(0.3, 0.26, 0.05, C.or, 0, -0.46, -0.03, 0.025), tube(0.032, 0.03, C.acier, 0.215, 0.07, 0).rotateZ(PI / 2));
  const e = ecran(0.35, 0.43, 256, 12, (c, L, H) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, L, H);
    c.textAlign = 'center';
    c.fillStyle = C.or;
    c.font = police(150);
    c.fillText(reps(), L / 2, H * 0.56);
    c.fillStyle = '#fff';
    c.font = police(34, 600);
    c.fillText('répétitions', L / 2, H * 0.75);
  });
  e.position.z = 0.0565;
  t.add(e);
  return { fixe: g, tete: t, ecran: e };
}

function garage() {
  const g = groupe(2.15, 0, 1.35);
  g.add(boite(2.3, 0.03, 1.75, '#aeb6bf', 0, 0.01, 0, 0.01));
  for (let i = 0; i < 9; i++) g.add(boite(0.13, 0.006, 0.07, i % 2 ? C.noir : '#f3c12f', -1.04 + i * 0.26, 0.036, 0.83, 0.002));
  for (const z of [-0.62, 0.62]) g.add(boite(0.18, 1.35, 0.13, C.orange, 0.1, 0.03, z, 0.02), boite(0.42, 0.04, 0.24, C.orange, 0.1, 0.03, z, 0.01));
  return g;
}

function voiture() {
  const g = groupe(2.25, 0.1, 1.35), c = '#4a90c9';
  g.add(boite(1.5, 0.25, 0.66, c, 0, 0.13, 0, 0.09), boite(0.86, 0.27, 0.58, c, -0.08, 0.34, 0, 0.1));
  g.add(boite(0.7, 0.17, 0.6, '#1c2a3c', -0.08, 0.38, 0, 0.05), boite(0.885, 0.15, 0.48, '#1c2a3c', -0.08, 0.385, 0, 0.05));
  for (const z of [-0.2, 0.2]) g.add(boite(0.02, 0.06, 0.13, lueur('#fff3cf', 0.9), 0.745, 0.24, z, 0.01), boite(0.02, 0.06, 0.12, lueur('#e23b32', 0.7), -0.745, 0.25, z, 0.01));
  for (const x of [-0.47, 0.47]) for (const z of [-0.3, 0.3]) g.add(tube(0.155, 0.11, C.noir, x, 0.045, z).rotateX(PI / 2), tube(0.085, 0.12, C.acier, x, 0.04, z).rotateX(PI / 2));
  // bras du pont
  for (const z of [-0.5, 0.5]) g.add(boite(0.9, 0.05, 0.07, C.noir, -0.1, 0.05, z * 0.62, 0.01), boite(0.1, 0.06, 0.4, C.noir, -0.15, 0.04, z, 0.01));
  return figerSurPlace(g);
}

function tele(ponts) {
  const g = groupe(0.72, 0, 1.0);
  g.rotation.y = 0.62;
  for (const a of [0, 2.09, 4.19]) {
    const p = tube(0.014, 0.85, C.bois, Math.sin(a) * 0.13, 0, Math.cos(a) * 0.13);
    p.rotation.set(-Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3);
    g.add(p);
  }
  g.add(boite(0.92, 0.56, 0.05, C.noir, 0, 0.8, 0, 0.02));
  // le Raspberry Pi qui fait tourner l'atelier, accroché dessous
  g.add(boite(0.15, 0.05, 0.1, C.vert, 0, 0.73, 0.02, 0.01), boule(0.012, lueur('#ff3b30', 2), 0.05, 0.755, 0.075));
  const e = ecran(0.86, 0.5, 512, 6, (c, L, H, dt, t) => {
    c.fillStyle = '#0f1826';
    c.fillRect(0, 0, L, H);
    ponts(t).forEach((p, i) => {
      const x = 14 + i * ((L - 14) / 3), l = (L - 14) / 3 - 14;
      c.fillStyle = p.libre ? '#2f9e58' : '#e8801a';
      c.beginPath();
      c.roundRect(x, 16, l, H - 32, 14);
      c.fill();
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.font = police(30);
      c.fillText(`Pont ${i + 1}`, x + l / 2, 66);
      c.font = police(24, 600);
      c.fillText(p.texte, x + l / 2, H / 2 + 20);
      if (!p.libre) {
        c.fillStyle = '#ffffff55';
        c.fillRect(x + 18, H - 62, l - 36, 12);
        c.fillStyle = '#fff';
        c.fillRect(x + 18, H - 62, (l - 36) * p.part, 12);
      }
    });
  });
  e.position.set(0, 1.08, 0.028);
  return { fixe: g, ecran: e };
}

function miroir() {
  // le miroir connecté, sur le mur de gauche
  const g = groupe(-3.46, 0.95, -0.55);
  g.rotation.y = PI / 2;
  g.add(boite(0.98, 1.62, 0.07, C.bois, 0, 0, 0, 0.015));
  const e = ecran(0.86, 1.5, 512, 1, (c, L, H) => {
    const d = new Date(), f = (o) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', ...o }).format(d);
    const grad = c.createLinearGradient(0, 0, L, H);
    grad.addColorStop(0, '#2b3644');
    grad.addColorStop(0.5, '#11161d');
    grad.addColorStop(1, '#1d2631');
    c.fillStyle = grad;
    c.fillRect(0, 0, L, H);
    c.fillStyle = '#fff';
    c.textAlign = 'left';
    c.font = police(118, 300);
    c.fillText(f({ hour: '2-digit', minute: '2-digit' }), 38, 150);
    c.font = police(36, 400);
    c.fillText(f({ weekday: 'long', day: 'numeric', month: 'long' }), 42, 206);
    c.globalAlpha = 0.75;
    c.fillText('Montpellier', 42, 256);
    c.globalAlpha = 1;
    c.font = police(42, 400);
    c.fillText('Fabien Bounoir', 42, H - 118);
    c.font = police(32, 300);
    c.fillText('développeur full stack', 42, H - 68);
  });
  e.position.set(0, 0.81, 0.037);
  return { fixe: g, ecran: e };
}

function chat() {
  const g = groupe(-1.55, 0.02, 1.55), p = '#e39a52', b = '#fff4e4';
  g.rotation.y = 0.7;
  g.add(boule(0.2, p, 0, 0.19, -0.04, 0.85, 1, 1.05), boule(0.13, b, 0, 0.17, 0.07, 0.8, 1.05, 0.8), boule(0.05, b, -0.07, 0.035, 0.15), boule(0.05, b, 0.07, 0.035, 0.15));
  const tete = groupe(0, 0.44, 0.07, boule(0.145, p, 0, 0, 0, 1.08, 0.94, 0.95), boule(0.06, b, 0, -0.045, 0.1, 1.1, 0.75, 0.8), boule(0.014, '#d0706a', 0, -0.02, 0.15));
  for (const s of [-1, 1]) tete.add(piece(new THREE.ConeGeometry(0.052, 0.1, 4), p, s * 0.085, 0.135, 0, 0, PI / 4, -s * 0.22), boule(0.02, C.noir, s * 0.055, 0.022, 0.127, 1, 1.25, 0.6));
  const queue = groupe(0.02, 0.07, -0.2);
  for (let i = 0; i < 7; i++) queue.add(boule(0.042 - i * 0.002, i > 4 ? b : p, Math.sin(i * 0.42) * 0.2, i * 0.018, -i * 0.045));
  g.add(tete, queue);
  return { g, tete, queue };
}

function litiere() {
  const g = groupe(-2.95, 0, 2.05);
  g.rotation.y = 0.9;
  g.add(boite(0.62, 0.24, 0.6, C.blanc, 0, 0.02, 0, 0.06), boule(0.33, C.blanc, 0, 0.47, 0));
  g.add(tube(0.2, 0.05, '#4a5563', 0, 0.42, 0.29).rotateX(PI / 2), boite(0.1, 0.014, 0.01, lueur('#46c7e8', 1.4), 0, 0.16, 0.302, 0.004));
  return g;
}

/** Fusionne les pièces d'un groupe mobile sans perdre sa position. */
function figerSurPlace(g) {
  const p = g.position.clone();
  g.position.set(0, 0, 0);
  const f = figer(g);
  f.position.copy(p);
  return f;
}

/* ---------- trams ---------- */

const vitres = new THREE.MeshStandardMaterial({ color: '#18222f', roughness: 0.4, emissive: '#ffdf9e', emissiveIntensity: 0 });
const LIVREES = { 1: ['#005ca9', '#fff'], 2: ['#ef7d00', '#f7d54a'], 3: ['#c8d400', '#1d6f8a'], 4: ['#4b2a0e', '#d9b45b'], 5: ['#287431', '#f3efe2'] };

function rame(ligne) {
  const [c, motif] = LIVREES[ligne];
  const g = groupe(0, 0, 0), caisses = [];
  for (let i = 0; i < 5; i++) {
    const bout = i === 0 || i === 4, l = bout ? 0.56 : 0.44, k = groupe(0, 0, 0);
    k.add(boite(0.36, 0.46, l, c, 0, 0.05, 0, bout ? 0.09 : 0.035), boite(0.368, 0.17, l * (bout ? 0.72 : 0.84), vitres, 0, 0.26, bout ? (i ? 0.05 : -0.05) : 0, 0.02), boite(0.2, 0.05, l * 0.6, C.acier, 0, 0.5, 0, 0.02));
    if (bout) {
      const s = i ? -1 : 1;
      k.add(boite(0.28, 0.2, 0.05, '#18222f', 0, 0.25, s * (l / 2 - 0.02), 0.02));
      for (const x of [-0.11, 0.11]) k.add(boite(0.05, 0.03, 0.02, i ? lueur('#e23b32', 1) : lueur('#fff3cf', 1.6), x, 0.13, s * (l / 2 - 0.005), 0.008));
    }
    // le motif de la livrée : deux ailes en chevron de chaque côté
    for (const s of [-1, 1]) for (const a of [-1, 1]) {
      const aile = boite(0.006, 0.022, 0.09, motif, s * 0.182, 0.14, a * 0.036, 0.002);
      aile.rotation.x = a * 0.5;
      k.add(aile);
    }
    const f = figer(k);
    caisses.push(f);
    g.add(f);
  }
  return { g, caisses, ecarts: [0.98, 0.47, 0, -0.47, -0.98] };
}

/* ---------- assemblage ---------- */

export function creerScene() {
  const scene = new THREE.Scene();
  const anime = [];
  const etat = { reps: 0, charge: 0 };

  // Atelier de démonstration : trois ponts qui se libèrent à tour de rôle.
  const ponts = (t) => [['Pneus avant', 26, 0], ['Géométrie', 38, 11], ['Équilibrage', 31, 20]].map(([texte, d, o]) => {
    const p = ((t + o) % d) / d;
    return p < 0.78 ? { texte, part: p / 0.78, libre: false } : { texte: 'Libre', part: 0, libre: true };
  });

  const m = montre(() => String(etat.reps)), tv = tele(ponts), mi = miroir(), mi2 = chat();
  scene.add(figer(groupe(0, 0, 0, coque(), bureau(), etagere(), salle(), garage(), litiere(), m.fixe, tv.fixe, mi.fixe)));

  // tapis
  const tapis = tube(0.95, 0.02, '#f1e6d2', -1.2, 0.02, 0.75, 0.95, 48);
  scene.add(tapis, tube(0.72, 0.024, '#e4c79a', -1.2, 0.02, 0.75, 0.72, 48));

  // les écrans reprennent la pose de leur support, qui vient d'être figé
  const poser = (e, support) => { support.clear(); support.add(e); scene.add(support); anime.push(e.userData.anime); };
  poser(tv.ecran, tv.fixe);
  poser(mi.ecran, mi.fixe);
  m.fixe.clear();
  m.fixe.add(m.tete);
  scene.add(m.fixe);
  anime.push(m.ecran.userData.anime);

  const carte = ecran(1.34, 0.76, 1024, 15, (c, L, H, dt) => dessiner(c, L, H, dt, { fond: '#0d1a33', bord: '#fff', bus: '#7f93b8' }));
  carte.position.set(-1.7, 1.45, -2.283);
  scene.add(carte);
  anime.push(carte.userData.anime);

  // La barre monte et descend, la montre compte, puis repos.
  const b = barre(), SERIE = 8, REP = 2.6, REPOS = 6;
  scene.add(b);
  anime.push((t) => {
    const u = t % (SERIE * REP + REPOS), enSerie = u < SERIE * REP;
    b.position.y = 1.32 - (enSerie ? 0.52 * (0.5 - 0.5 * Math.cos((u / REP) * 2 * PI)) : 0);
    etat.reps = enSerie ? Math.floor(u / REP) : SERIE;
  });

  // La voiture suit l'état du pont 1.
  const v = voiture();
  scene.add(v);
  anime.push((t, dt) => {
    v.position.y = THREE.MathUtils.damp(v.position.y, ponts(t)[0].libre ? 0.08 : 0.72, 1.6, dt);
  });

  scene.add(mi2.g);
  anime.push((t) => {
    mi2.queue.rotation.y = Math.sin(t * 1.3) * 0.35;
    mi2.tete.rotation.y = Math.sin(t * 0.37) ** 5 * 0.8;
    mi2.tete.rotation.z = Math.sin(t * 0.5) ** 9 * 0.2;
  });

  const p = voie(), L = p.getLength(), q = new THREE.Vector2(), tan = new THREE.Vector2();
  p.arcLengthDivisions = 600;
  p.updateArcLengths();
  const rames = [1, 2, 3].map((n) => rame(n));
  rames.forEach((r, i) => {
    scene.add(r.g);
    anime.push((t) => {
      const tete = t * 0.75 + (i * L) / 3;
      r.caisses.forEach((k, j) => {
        const u = (((tete + r.ecarts[j]) / L) % 1 + 1) % 1;
        p.getPointAt(u, q);
        p.getTangentAt(u, tan);
        k.position.set(q.x, -0.53, q.y);
        k.rotation.y = Math.atan2(tan.x, tan.y);
      });
    });
  });

  /* lumière : le jour et la nuit sont deux réglages entre lesquels on glisse */
  const soleil = new THREE.DirectionalLight('#fff', 1);
  soleil.position.set(6.5, 9, 5);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  Object.assign(soleil.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 26 });
  soleil.shadow.normalBias = 0.025;
  soleil.shadow.radius = 5;
  const ciel = new THREE.HemisphereLight('#fff', '#fff', 1);
  const lampe = new THREE.PointLight('#ffcf8a', 0, 5, 1.6), neon = new THREE.PointLight('#5aa9ff', 0, 5, 1.6), atelier = new THREE.PointLight('#ffb067', 0, 3.6, 1.6);
  lampe.position.set(-2.3, 1.6, -1.5);
  neon.position.set(-1.6, 1.5, -1.5);
  atelier.position.set(1.6, 1.9, 1.6);
  const vitre = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.35, color: '#cfe8fb' }));
  vitre.position.set(1.55, 1.84, -2.73);
  scene.add(soleil, soleil.target, ciel, lampe, neon, atelier, vitre);

  const JOUR = { fond: '#cfe3f3', s: '#ffeacb', si: 2.9, c1: '#f2f8ff', c2: '#d8c3a5', ci: 2.35, l: 0 };
  const NUIT = { fond: '#13204a', s: '#8ea9ff', si: 0.75, c1: '#5570c8', c2: '#2b2a52', ci: 0.95, l: 1 };
  scene.background = new THREE.Color();
  const col = new THREE.Color();
  let part = null;
  const nuit = (k) => {
    if (k === part) return;
    part = k;
    const mix = (c, a) => c.set(JOUR[a]).lerp(col.set(NUIT[a]), k), n = (a) => JOUR[a] + (NUIT[a] - JOUR[a]) * k;
    mix(scene.background, 'fond');
    mix(soleil.color, 's');
    mix(ciel.color, 'c1');
    mix(ciel.groundColor, 'c2');
    soleil.intensity = n('si');
    ciel.intensity = n('ci');
    lampe.intensity = 9 * k;
    neon.intensity = 4 * k;
    atelier.intensity = 7 * k;
    vitres.emissiveIntensity = 0.9 * k;
    vitre.material.color.set(JOUR.fond).lerp(col.set('#2a3f86'), k);
  };
  nuit(0);

  return { scene, nuit, animer: (t, dt, reel) => anime.forEach((f) => f(t, dt, reel)) };
}

/** Points d'intérêt : où regarder (`c`), d'où (`d` : direction et recul), et la zone cliquable (`b` : taille). */
export const LIEUX = {
  tamtrambus: { c: [-1.7, 1.35, -2.2], d: [0.9, 0.7, 3.4], b: [1.6, 1.1, 0.5], e: [-1.7, 2.05, -2.2] },
  muscouns: { c: [1.85, 0.95, -1.2], d: [0.5, 2.1, 3.3], b: [2, 2, 1.4], e: [2.35, 2.2, -1.3] },
  liftmaster: { c: [1.7, 0.75, 1.3], d: [1.9, 1.5, 4], b: [2.6, 1.5, 1.7], e: [2.1, 1.6, 1.35] },
  parcours: { c: [-3.4, 1.75, -0.55], d: [3.4, 0.5, 1.5], b: [0.4, 1.7, 1.1], e: [-3.4, 2.75, -0.55] },
  projets: { c: [-3.3, 1.8, 1.35], d: [3.3, 0.6, 1.5], b: [0.5, 1.3, 1.8], e: [-3.3, 2.6, 1.35] },
  contact: { c: [-2.55, 0.95, -1.83], d: [0.9, 1.3, 1.9], b: [0.3, 0.2, 0.4], e: [-2.62, 1.05, -1.75] },
};
