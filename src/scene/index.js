// La scène : le décor fixe, puis tout ce qui bouge, s'allume ou réagit.
import * as THREE from 'three';
import { dessiner } from '../reseau.js';
import { peindreLed, rangees } from '../led.js';
import { PI, C, mat, lueur, metal, laque, piece, boite, bloc, tube, boule, tour, extruder, profil, groupe, tourner, figer, figerSurPlace, souffler, ombre, ecran, affiche, police } from './outils.js';
import { decor, voie, voiture, disque, SOL, LAMPADAIRES } from './decor.js';
import { creerMilo, creerVie } from './milo.js';

/* ---------- trams ---------- */

const LIVREES = {
  // les hirondelles de la ligne 1, les fleurs de la 2, les fonds marins de la 3
  1: { c: '#0a5cab', motif(x) { for (const [X, Y, s, a] of [[90, 420, 1.1, -0.3], [250, 385, 1.5, 0.2], [410, 430, 1, -0.1], [170, 470, 0.8, 0.4], [340, 480, 0.8, -0.4], [60, 45, 0.7, 0.2], [440, 42, 0.8, -0.2]]) { x.save(); x.translate(X, Y); x.rotate(a); x.scale(s, s); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 8); x.quadraticCurveTo(-18, -22, -58, -26); x.quadraticCurveTo(-26, -8, -14, 14); x.lineTo(-20, 40); x.lineTo(0, 22); x.lineTo(20, 40); x.lineTo(14, 14); x.quadraticCurveTo(26, -8, 58, -26); x.quadraticCurveTo(18, -22, 0, 8); x.fill(); x.restore(); } } },
  2: { c: '#ee7a06', motif(x) { [[70, 420, 44, '#f8d33a'], [185, 470, 34, '#d5302f'], [280, 405, 50, '#fff3d6'], [400, 465, 40, '#f8d33a'], [470, 390, 28, '#7fb035'], [110, 40, 26, '#d5302f'], [390, 44, 30, '#f8d33a']].forEach(([X, Y, r, c], i) => { x.fillStyle = c; for (let k = 0; k < 6; k++) { const a = k * 1.047 + i; x.beginPath(); x.ellipse(X + Math.cos(a) * r * 0.62, Y + Math.sin(a) * r * 0.62, r * 0.5, r * 0.3, a, 0, 7); x.fill(); } x.fillStyle = '#7a3a10'; x.beginPath(); x.arc(X, Y, r * 0.27, 0, 7); x.fill(); }); } },
  3: { c: '#b9c900', motif(x) { for (const [X, Y, s, c] of [[90, 425, 1.2, '#1a7f93'], [250, 470, 0.9, '#fff'], [380, 410, 1.3, '#1d5f86'], [460, 480, 0.8, '#e2562c'], [120, 44, 0.8, '#1a7f93'], [400, 42, 0.7, '#fff']]) { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = c; x.beginPath(); x.ellipse(0, 0, 40, 19, 0, 0, 7); x.moveTo(30, 0); x.lineTo(64, -20); x.lineTo(64, 20); x.fill(); x.fillStyle = '#0c2c3a'; x.beginPath(); x.arc(-22, -4, 4, 0, 7); x.fill(); x.restore(); } } },
};
const vitres = [];

function rame(ligne) {
  const { motif } = LIVREES[ligne]; let { c } = LIVREES[ligne];
  const g = groupe(), caisses = [], peinture = laque(c), noir = mat('#0f1722', { roughness: 0.12, metalness: 0.2 });
  // deux dessins côte à côte : caisse du milieu, caisse de tête ; et la même chose pour ce qui s'allume
  const flanc = (allume) => {
    const cv = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), x = cv.getContext('2d');
    for (const bout of [0, 1]) {
      x.save(); x.translate(bout * 512, 0); x.beginPath(); x.rect(0, 0, 512, 512); x.clip();
      x.fillStyle = allume ? '#000' : c; x.fillRect(0, 0, 512, 512);
      if (!allume) motif(x);
      x.fillStyle = allume ? '#000' : '#131d2a'; x.beginPath(); x.roundRect(16, 86, 480, 214, 26); x.fill();
      for (const [a, l, h] of bout ? [[34, 200, 176], [252, 104, 344], [374, 104, 176]] : [[34, 104, 176], [160, 192, 344], [374, 104, 176]]) { x.fillStyle = allume ? '#ffdf9e' : h > 200 ? '#22303f' : '#2b3b4d'; x.beginPath(); x.roundRect(a, 104, l, allume ? 176 : h, 14); x.fill(); if (h > 200 && !allume) { x.fillStyle = c; x.fillRect(a + l / 2 - 3, 104, 6, h); } }
      x.restore();
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  const cote = new THREE.MeshPhysicalMaterial({ map: flanc(false), emissiveMap: flanc(true), emissive: '#fff', emissiveIntensity: 0, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
  vitres.push(cote);
  for (let i = 0; i < 5; i++) {
    const bout = i === 0 || i === 4, l = bout ? 0.56 : 0.44, s = i ? -1 : 1, k = groupe();
    if (bout) {
      const nez = extruder(profil([[-0.28, 0.05], [0.2, 0.05], [0.255, 0.1], [0.265, 0.2], [0.13, 0.46], [0.06, 0.49], [-0.28, 0.49]]), 0.3, peinture, 0.025, 4), vitre = extruder(profil([[0.288, 0.235], [0.158, 0.475], [0.1, 0.475], [0.23, 0.235]]), 0.25, noir, 0.012, 3);
      nez.rotation.y = vitre.rotation.y = -PI / 2;
      k.add(nez, vitre);
      for (const x of [-0.11, 0.11]) k.add(boule(0.022, i ? lueur('#e23b32', 1) : lueur('#fff3cf', 1.8), x, 0.17, 0.283, 1.3, 0.7, 0.5));
      k.add(bloc(0.16, 0.045, 0.004, lueur('#ffb300', 0.9), 0, 0.105, 0.29));
    } else k.add(boite(0.35, 0.44, l, peinture, 0, 0.05, 0, 0.03));
    for (const d of [-1, 1]) {
      const p = new THREE.PlaneGeometry(bout ? 0.4 : 0.42, 0.42), uv = p.attributes.uv;
      for (let j = 0; j < uv.count; j++) uv.setX(j, ((d * (bout ? 1 : 1) > 0 ? 1 - uv.getX(j) : uv.getX(j)) + (bout ? 1 : 0)) / 2);
      if (d > 0) for (let j = 0; j < uv.count; j++) uv.setX(j, (bout ? 1.5 : 0.5) - uv.getX(j)); // les motifs ne sont pas en miroir
      k.add(piece(p, cote, d * 0.1765, 0.272, bout ? -0.075 : 0, 0, (d * PI) / 2));
    }
    k.add(boite(0.24, 0.05, l * 0.62, C.gris, 0, 0.49, bout ? -0.08 : 0, 0.015), bloc(0.3, 0.05, l * 0.8, C.noir, 0, 0.0, 0));
    if (i < 4) k.add(boite(0.29, 0.38, 0.07, '#2a2e35', 0, 0.07, bout ? -0.3 : -0.24, 0.01));
    if (i === 2) k.add(tourner(bloc(0.012, 0.26, 0.012, C.noir, 0, 0, 0), 0.9), tourner(bloc(0.012, 0.26, 0.012, C.noir, 0, 0, 0), -0.8), bloc(0.24, 0.012, 0.03, C.noir, 0, 0.855, -0.01)), k.children.at(-3).position.set(0, 0.62, 0.1), k.children.at(-2).position.set(0, 0.77, 0.08);
    if (s < 0 && bout) k.rotation.y = PI;
    const f = figer(groupe(0, 0, 0, k));
    caisses.push(f);
    g.add(f);
  }
  /** La livrée en or, pour qui a tout trouvé. */
  const dorer = () => { c = '#eeb02c'; cote.map = flanc(false); peinture.color.set(c); peinture.metalness = 0.6; peinture.roughness = 0.25; cote.metalness = 0.35; };
  return { g, caisses, ecarts: [1.02, 0.49, 0, -0.49, -1.02], dorer };
}

/* ---------- objets animés ---------- */

/** Barre chargeable : au-delà d'un certain poids, elle plie, comme dans le logo de Muscouns. */
function barre() {
  const g = groupe(2.35, 1.2, -1.24), geo = new THREE.CylinderGeometry(0.016, 0.016, 2.1, 14, 40).rotateZ(PI / 2), tige = piece(geo, metal()), base = geo.attributes.position.clone(), paires = [];
  g.add(tige);
  [[0.25, C.noir], [0.25, C.noir], [0.18, C.or], [0.25, C.bleu], [0.25, C.rouge], [0.25, C.orange]].forEach(([r, c], i) => {
    const p = [-1, 1].map((s) => { const k = figerSurPlace(groupe(0, 0, 0, disque(r, 0.045, laque(c), 0))); k.userData.x = s * (0.7 + i * 0.05); g.add(k); return k; });
    paires.push(p);
  });
  let pli = 0, voulu = 0, n = 3;
  const plier = (dt) => {
    pli = THREE.MathUtils.damp(pli, voulu, 5, dt);
    const p = geo.attributes.position, y = (x) => -pli * Math.max(0, Math.abs(x) - 0.5) ** 1.6;
    for (let i = 0; i < p.count; i++) p.setY(i, base.getY(i) + y(base.getX(i)));
    p.needsUpdate = true;
    paires.forEach((d, i) => d.forEach((k) => {
      const x = k.userData.x, vu = i < n;
      k.visible = vu || Math.abs(k.position.x - x) < 0.35 - 0.001;
      k.position.x = THREE.MathUtils.damp(k.position.x, vu ? x : x + Math.sign(x) * 0.5, 7, dt);
      k.position.y = y(x);
      k.rotation.z = -Math.sign(x) * pli * 1.6 * Math.max(0, Math.abs(x) - 0.5) ** 0.6;
    }));
  };
  plier(9);
  return { g, plier, charger(k) { n = k; voulu = Math.max(0, k - 3) * 0.32; }, get n() { return n; } };
}

function montre(reps) {
  // une grande Apple Watch sur son socle : elle compte les répétitions de la barre
  const g = groupe(1.02, 0, -0.62);
  g.rotation.y = 0.42;
  g.add(tour([[0, 0], [0.17, 0], [0.17, 0.02], [0.05, 0.05], [0.022, 0.09], [0.022, 0.6], [0, 0.6]], metal()));
  const t = groupe(0, 0.86, 0);
  t.rotation.x = -0.12;
  t.add(boite(0.42, 0.5, 0.11, mat('#15161a', { roughness: 0.25, metalness: 0.7 }), 0, -0.25, 0, 0.055), boite(0.3, 0.3, 0.045, C.or, 0, 0.2, -0.03, 0.022), boite(0.3, 0.3, 0.045, C.or, 0, -0.5, -0.03, 0.022), tourner(tube(0.034, 0.03, metal(C.or), 0.215, 0.07, 0), 0, 0, PI / 2));
  t.children.at(-1).position.set(0.218, 0.08, 0);
  for (let i = 0; i < 4; i++) t.add(tourner(tube(0.012, 0.005, '#8d7a4e', 0, 0, 0), PI / 2)), t.children.at(-1).position.set(0, -0.3 - i * 0.045, -0.006);
  const e = ecran(0.35, 0.43, 256, 12, (c, L, H) => {
    const r = reps();
    c.fillStyle = '#000'; c.fillRect(0, 0, L, H);
    c.lineWidth = 16; c.lineCap = 'round';
    c.strokeStyle = '#3a3222'; c.beginPath(); c.arc(L / 2, H * 0.46, 98, 0, 7); c.stroke();
    c.strokeStyle = C.or; c.beginPath(); c.arc(L / 2, H * 0.46, 98, -PI / 2, -PI / 2 + (r.part || 0.001) * 2 * PI); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = C.or; c.font = police(r.gros.length > 2 ? 62 : 118, 800); c.fillText(r.gros, L / 2, H * 0.49);
    c.fillStyle = '#fff'; c.font = police(30, 600); c.fillText(r.petit, L / 2, H * 0.88);
  });
  e.position.z = 0.0565;
  const f = figerSurPlace(t);
  f.rotation.x = -0.12;
  f.add(e);
  g.add(f);
  return { g, ecran: e };
}

function tele(etat) {
  const g = groupe(0.72, 0, 1.0), pied = groupe();
  g.rotation.y = 0.62;
  for (const a of [0, 2.09, 4.19]) { const p = tube(0.013, 0.85, C.bois, Math.sin(a) * 0.13, 0, Math.cos(a) * 0.13); p.rotation.set(-Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3); pied.add(p); }
  pied.add(boite(0.92, 0.56, 0.05, C.noir, 0, 0.8, 0, 0.015));
  // le Raspberry Pi, accroché dessous, avec ses ports et ses broches
  pied.add(boite(0.19, 0.012, 0.12, C.vert, 0, 0.72, 0.05, 0.004), bloc(0.04, 0.03, 0.035, metal(), 0.07, 0.732, 0.02), bloc(0.04, 0.03, 0.035, metal(), 0.07, 0.732, 0.07), bloc(0.035, 0.01, 0.035, C.noir, -0.01, 0.732, 0.05), bloc(0.13, 0.012, 0.01, C.or, -0.02, 0.732, 0.1));
  g.add(figer(pied));
  const led = boule(0.011, mat('#ff3b30', { emissive: '#ff3b30', emissiveIntensity: 2.01 }), -0.08, 0.742, 0.1);
  g.add(led);
  const e = ecran(0.86, 0.5, 768, 6, (c, L, H, dt, t) => {
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    if (etat.panne > 0) {
      c.fillStyle = '#1b1210'; c.fillRect(0, 0, L, H); c.fillStyle = '#ffb067';
      c.font = police(50); c.fillText('Serveur débranché', L / 2, H * 0.45);
      c.font = police(34, 500); c.fillText(etat.panne > 2 ? 'Je le cherche sur le réseau' + '.'.repeat(1 + (Math.floor(t * 2) % 3)) : 'Trouvé !', L / 2, H * 0.62);
      return;
    }
    c.fillStyle = '#0f1826'; c.fillRect(0, 0, L, H);
    c.fillStyle = '#fff'; c.textAlign = 'left'; c.font = police(30); c.fillText('Atelier', 24, 46);
    c.textAlign = 'right'; c.font = police(30, 500); c.fillText(new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(), L - 24, 46);
    c.textAlign = 'center';
    etat.ponts(t).forEach((p, i) => {
      const l = (L - 24) / 3 - 14, x = 19 + i * (l + 14);
      c.fillStyle = p.libre ? '#2f9e58' : '#e8801a'; c.beginPath(); c.roundRect(x, 68, l, H - 92, 18); c.fill();
      c.fillStyle = '#fff'; c.font = police(42); c.fillText(`Pont ${i + 1}`, x + l / 2, 134);
      c.font = police(31, 600); c.fillText(p.texte, x + l / 2, H / 2 + 44);
      if (!p.libre) { c.fillStyle = '#ffffff55'; c.beginPath(); c.roundRect(x + 24, H - 86, l - 48, 16, 8); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x + 24, H - 86, Math.max(16, (l - 48) * p.part), 16, 8); c.fill(); }
    });
  });
  e.position.set(0, 1.08, 0.028);
  g.add(e);
  return { g, ecran: e, led };
}

function miroir() {
  const g = groupe(-3.46, 0.95, -0.55);
  g.rotation.y = PI / 2;
  g.add(figer(groupe(0, 0, 0, boite(0.98, 1.62, 0.07, C.bois, 0, 0, 0, 0.015), boite(0.9, 1.54, 0.074, C.noir, 0, 0.04, 0, 0.01))));
  const e = ecran(0.86, 1.5, 512, 1, (c, L, H) => {
    const d = new Date(), f = (o) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', ...o }).format(d), r = c.createLinearGradient(0, 0, L, H);
    [[0, '#3b4a5c'], [0.32, '#1c242e'], [0.36, '#2f3c4b'], [0.5, '#11161d'], [1, '#222d39']].forEach(([p, k]) => r.addColorStop(p, k));
    c.fillStyle = r; c.fillRect(0, 0, L, H);
    c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.font = police(118, 300); c.fillText(f({ hour: '2-digit', minute: '2-digit' }), 38, 150);
    c.font = police(36, 400); c.fillText(f({ weekday: 'long', day: 'numeric', month: 'long' }), 42, 206);
    // les prochains trams, comme sur le vrai
    rangees(3).forEach(([l, dest, q], i) => { const y = H * 0.42 + i * 58; c.fillStyle = l ? LIVREES[l]?.c ?? '#888' : '#0000'; c.beginPath(); c.arc(60, y - 11, 21, 0, 7); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = police(28); c.fillText(l, 60, y - 1); c.textAlign = 'left'; c.font = police(30, 400); c.fillText(dest, l ? 96 : 42, y, 260); c.textAlign = 'right'; c.font = police(30, 700); c.fillText(q, L - 38, y); });
    c.textAlign = 'left'; c.font = police(42, 400); c.fillText('Fabien Bounoir', 42, H - 118);
    c.font = police(32, 300); c.fillText('développeur full stack', 42, H - 68);
  });
  e.position.set(0, 0.81, 0.039);
  g.add(e);
  return { g, ecran: e };
}

function ventilateur() {
  const g = groupe(0.42, 0, -2.05), cage = groupe(0, 0.42, 0), chrome = metal(C.chrome, 0.16);
  g.rotation.y = 0.55;
  for (const r of [0.33, 0.27, 0.21, 0.15, 0.09]) for (const z of [-1, 1]) cage.add(piece(new THREE.TorusGeometry(r, 0.0045, 6, 40), chrome, 0, 0, z * (0.03 + (0.33 - r) * 0.16)));
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * PI; for (const z of [-1, 1]) { const k = bloc(0.005, 0.29, 0.005, chrome); k.position.set(Math.sin(a) * 0.19, Math.cos(a) * 0.19, z * 0.052); k.rotation.set(0, 0, -a); cage.add(k); } }
  const socle = groupe(0, 0, 0, piece(new THREE.TorusGeometry(0.4, 0.016, 10, 40, PI * 1.12), chrome, 0, 0.42, 0, 0, 0, PI * 0.94), tourner(tube(0.08, 0.1, C.noir), PI / 2));
  socle.children[1].position.set(0, 0.42, -0.07);
  for (const z of [-0.16, 0.16]) socle.add(tourner(tube(0.014, 0.62, chrome), 0, 0, PI / 2)), socle.children.at(-1).position.set(0, 0.018, z);
  for (const x of [-0.3, 0.3]) socle.add(tourner(tube(0.014, 0.34, chrome), PI / 2)), socle.children.at(-1).position.set(x, 0.018, 0);
  const pales = groupe(0, 0.42, 0);
  for (let i = 0; i < 3; i++) { const p = groupe(0, 0, 0, tourner(boule(0.13, '#2b2f36', 0, 0.15, 0, 0.62, 1, 0.08), 0, 0.5)); p.rotation.z = (i * 2 * PI) / 3; pales.add(p); }
  g.add(figer(groupe(0, 0, 0, cage, socle)), figerSurPlace(pales));
  return { g, pales: g.children[1] };
}

function robot() {
  // la mascotte de Bouns'Bot
  const g = groupe(-3.29, 1.545, 0.72), r = laque('#d9463b');
  g.rotation.y = PI / 2;
  g.add(boite(0.2, 0.11, 0.13, r, 0, 0, 0, 0.04), boule(0.135, r, 0, 0.22, 0, 1.12, 0.86, 0.9), boite(0.2, 0.11, 0.05, '#10151d', 0, 0.165, 0.09, 0.024), tube(0.007, 0.08, C.gris, 0, 0.32, 0), boule(0.022, lueur('#ffd447', 1.2), 0, 0.41, 0));
  for (const s of [-1, 1]) g.add(boule(0.02, lueur('#8fe3ff', 1.6), s * 0.048, 0.222, 0.115, 1, 1.3, 0.5), boule(0.03, r, s * 0.13, 0.07, 0), boule(0.028, C.gris, s * 0.15, 0.22, 0, 0.5, 1, 1));
  return figerSurPlace(g);
}

function lampe() {
  const g = groupe(-2.62, 0.85, -2.28), l = laque(C.anis), ampoule = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffdf9a', emissiveIntensity: 0 });
  g.add(tour([[0, 0], [0.09, 0], [0.09, 0.012], [0.02, 0.025], [0, 0.025]], l), tourner(tube(0.009, 0.34, l), 0, 0, 0.3), tourner(tube(0.009, 0.32, l), 0, 0, -0.62), boule(0.016, metal(), -0.1, 0.35, 0));
  g.children[1].position.set(-0.05, 0.18, 0);
  g.children[2].position.set(-0.005, 0.475, 0);
  const tete = groupe(0.1, 0.6, 0.02, piece(new THREE.LatheGeometry([[0.03, 0.09], [0.045, 0.07], [0.12, -0.06]].map((p) => new THREE.Vector2(...p)), 32), mat(C.anis, { side: THREE.DoubleSide, roughness: 0.4 })), boule(0.036, ampoule, 0, -0.012, 0));
  tete.rotation.set(0.25, 0, 0.35);
  g.add(tete);
  return { g: figerSurPlace(g), ampoule };
}

/* ---------- assemblage ---------- */

/** `trouver(nom)` est appelé quand un secret est découvert, `son` joue les bruits (voir oeufs.js). */
export async function creerScene({ trouver = () => {}, son = {} } = {}) {
  const scene = new THREE.Scene(), anime = [], camera = new THREE.Vector3(9, 7, 11), oeufs = [];
  const zone = (nom, [x, y, z], [w, h, d], agir, suivi) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, y, z); m.updateMatrixWorld(); m.userData = { nom, agir, suivi }; oeufs.push(m); return m; };
  const etat = { reps: 0, repos: false, panne: 0, vent: 0.6, lampe: null, express: 0, robot: 0 };
  // Atelier de démonstration : trois ponts qui se libèrent à tour de rôle.
  etat.ponts = (t) => [['Pneus avant', 26, 0], ['Géométrie', 38, 11], ['Équilibrage', 31, 20]].map(([texte, d, o]) => { const p = ((t + o) % d) / d; return p < 0.78 ? { texte, part: p / 0.78, libre: false } : { texte: 'Libre', part: 0, libre: true }; });

  scene.add(figer(await decor()));
  for (const o of [[2.9, 1.3, -1.55, -2.05], [1.1, 1.1, -1.65, -1.15], [2.5, 1.9, 2.35, -1.65, 0.033, 0.3], [2.5, 1.5, 2.2, 1.35, 0.026, 0.5], [1.4, 1.4, -2.9, 0.62], [1, 1, -1.95, 2.02], [1, 0.95, -3.02, 2.1], [0.5, 0.5, 1.02, -0.62, 0.034], [0.6, 0.6, 0.72, 1], [0.9, 0.6, 0.42, -2.05]]) scene.add(ombre(...o));
  scene.add(ombre(17, 16.4, 0.3, -0.3, -1.62, 0.5)); // l'ombre de l'île sur le vide

  await souffler();
  /* écrans */
  const carte = ecran(1.36, 0.78, 1024, 15, (c, L, H, dt) => dessiner(c, L, H, dt, { fond: '#0b1730', bord: '#fff', bus: '#7f93b8' }));
  carte.position.set(-1.7, 1.45, -2.286);
  const panneau = ecran(1.2, 0.36, 1056, 1, (c, L, H) => peindreLed(c, L, H, etat.express > 0 ? [['M', 'Milo Express', 'miaou'], ...rangees(2)] : rangees(3)));
  panneau.position.set(1.15, SOL + 1.39, 4.862);
  const mi = miroir(), tv = tele(etat), m = montre(() => (b.n > 5 ? { gros: 'Record', petit: 'la barre plie', part: 1 } : { gros: String(etat.reps), petit: etat.repos ? 'repos' : 'répétitions', part: etat.reps / 8 }));
  const nom = affiche(1.5, 0.15, 768, (c, L, H) => { c.fillStyle = C.bleu; c.fillRect(0, 0, L, H); c.fillStyle = '#fff'; c.font = police(54, 800); c.textBaseline = 'middle'; c.fillText('Comédie', 24, H / 2 + 5); ['#ef7d00', '#0a5cab'].forEach((k, i) => { c.beginPath(); c.fillStyle = '#fff'; c.arc(L - 46 - i * 68, H / 2, 29, 0, 7); c.fill(); c.beginPath(); c.fillStyle = k; c.arc(L - 46 - i * 68, H / 2, 26, 0, 7); c.fill(); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = police(36, 800); c.fillText(String(2 - i), L - 46 - i * 68, H / 2 + 4); }); });
  nom.position.set(-0.2, SOL + 0.99, 5.09);
  const plaque = bloc(1.54, 0.19, 0.03, C.noir, -0.2, SOL + 0.895, 5.073);
  scene.add(carte, panneau, mi.g, tv.g, m.g, nom, plaque);
  anime.push(...[carte, panneau, mi.ecran, tv.ecran, m.ecran].map((e) => e.userData.anime));

  /* cadres et néon */
  const cadre = (w, h, x, y, z, peindre, ry = 0) => { const g = groupe(x, y, z, boite(w + 0.05, h + 0.05, 0.03, C.bois, 0, -h / 2 - 0.025, 0, 0.006), affiche(w, h, 384, peindre)); g.children[1].position.z = 0.017; g.rotation.y = ry; scene.add(g); };
  cadre(0.42, 0.56, 3.12, 1.95, -2.62, (c, L, H) => { c.fillStyle = '#1a1a1c'; c.fillRect(0, 0, L, H); c.strokeStyle = c.fillStyle = C.or; c.lineWidth = 26; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(78, H * 0.36); c.lineTo(L / 2, H * 0.44); c.lineTo(L - 78, H * 0.36); c.stroke(); for (const s of [-1, 1]) { c.beginPath(); c.roundRect(L / 2 + s * 106 - 17, H * 0.36 - 58, 34, 116, 12); c.fill(); c.beginPath(); c.roundRect(L / 2 + s * 142 - 9, H * 0.36 - 22, 18, 44, 7); c.fill(); } c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = police(46, 800); c.fillText('Muscouns', L / 2, H * 0.74); });
  cadre(0.5, 0.36, -3.47, 2.35, 0.62, (c, L, H) => { c.fillStyle = '#f7efe0'; c.fillRect(0, 0, L, H); [['#0a5cab', 0.3], ['#ee7a06', 0.45], ['#b9c900', 0.6], ['#287431', 0.75]].forEach(([k, y], i) => { c.strokeStyle = k; c.lineWidth = 15; c.lineJoin = 'round'; c.beginPath(); c.moveTo(26, H * y); c.lineTo(L * (0.25 + i * 0.09), H * y); c.lineTo(L * (0.42 + i * 0.09), H * (1.02 - y)); c.lineTo(L - 26, H * (1.02 - y)); c.stroke(); }); }, PI / 2);
  const neon = affiche(1.5, 0.5, 768, (c, L, H) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `italic ${police(190, 300)}`; c.lineJoin = 'round'; for (const [b, w, k] of [[60, 10, '#ff5a1f'], [22, 7, '#ff9a4a'], [0, 3.5, '#fff1df']]) { c.shadowColor = '#ff6a1a'; c.shadowBlur = b; c.lineWidth = w; c.strokeStyle = k; c.strokeText('bouns', L / 2, H / 2); } }, { transparent: true, toneMapped: false });
  neon.position.set(-1.72, 2.35, -2.625);
  scene.add(neon);

  await souffler();
  /* la barre monte et descend, la montre compte, puis repos */
  const b = barre(), SERIE = 8, REP = 2.6, REPOS = 6;
  scene.add(b.g);
  let decharge = 0;
  anime.push((t, dt) => {
    const u = t % (SERIE * REP + REPOS), serie = u < SERIE * REP && b.n < 6;
    b.g.position.y = THREE.MathUtils.damp(b.g.position.y, 1.33 - (serie ? 0.56 * (0.5 - 0.5 * Math.cos((u / REP) * 2 * PI)) : 0), 30, dt);
    etat.reps = u < SERIE * REP ? Math.floor(u / REP) : SERIE;
    etat.repos = !(u < SERIE * REP);
    b.plier(dt);
    if (decharge && (decharge -= dt) <= 0) { decharge = 0; b.charger(3); }
  });
  zone('barre', [2.35, 1.1, -1.24], [2.3, 0.95, 0.6], () => { b.charger(Math.min(6, b.n + 1)); decharge = 11; son.fer?.(); if (b.n === 6) trouver('barre'); });

  /* la voiture suit l'état du pont 1 */
  const v = voiture();
  scene.add(v);
  anime.push((t, dt) => { if (etat.panne <= 0) v.position.y = THREE.MathUtils.damp(v.position.y, etat.ponts(t)[0].libre ? 0.02 : 0.74, 1.6, dt); });
  anime.push((t, dt) => { etat.panne = Math.max(0, etat.panne - dt); tv.led.visible = etat.panne <= 0 || (etat.panne < 3 && t % 0.4 < 0.2); });
  zone('pi', [0.75, 0.75, 1.04], [0.4, 0.2, 0.4], () => { if (etat.panne <= 0) { etat.panne = 7; son.clic?.(); trouver('pi'); } });

  const vent = ventilateur(), bot = robot(), lp = lampe();
  scene.add(vent.g, bot, lp.g);
  anime.push((t, dt) => { etat.vent = Math.max(0.6, etat.vent - dt * 3); vent.pales.rotation.z -= dt * etat.vent; });
  zone('ventilateur', [0.42, 0.42, -2.05], [0.75, 0.85, 0.4], () => { etat.vent = 34; son.souffle?.(); trouver('ventilateur'); });
  const y0 = bot.position.y;
  anime.push((t, dt) => { etat.robot = Math.max(0, etat.robot - dt); const u = 1 - etat.robot / 1.2; bot.position.y = y0 + (etat.robot ? Math.abs(Math.sin(u * PI * 2)) * 0.16 : 0); bot.rotation.y = PI / 2 + (etat.robot ? u * u * (3 - 2 * u) * 2 * PI : 0); });
  zone('robot', [-3.27, 1.75, 0.72], [0.35, 0.5, 0.3], () => { etat.robot = 1.2; son.bip?.(); trouver('robot'); });

  /* trams */
  const p = voie(), L = p.getLength(), q = new THREE.Vector2(), tan = new THREE.Vector2();
  p.arcLengthDivisions = 600;
  p.updateArcLengths();
  const rames = [1, 2, 3].map(rame);
  rames.forEach((r, i) => {
    scene.add(r.g);
    r.zone = zone('tram', [0, 0, 0], [0.55, 0.7, 1.3], () => { son.cloche?.(); trouver('tram'); }, (z) => { z.position.copy(r.caisses[2].position).setY(-0.25); z.rotation.y = r.caisses[2].rotation.y; z.updateMatrixWorld(); });
    anime.push((t) => {
      const tete = t * 0.7 + (i * L) / 3;
      r.caisses.forEach((k, j) => { const u = (((tete + r.ecarts[j]) / L) % 1 + 1) % 1; p.getPointAt(u, q); p.getTangentAt(u, tan); k.position.set(q.x, SOL + 0.02, q.y); k.rotation.y = Math.atan2(tan.x, tan.y); });
    });
  });
  zone('panneau', [1.15, SOL + 1.4, 4.82], [1.3, 0.5, 0.2], () => { etat.express = 12; son.clic?.(); trouver('panneau'); });
  anime.push((t, dt) => { etat.express = Math.max(0, etat.express - dt); });

  await souffler();
  /* Milo */
  const milo = creerMilo(), vie = creerVie(milo);
  scene.add(milo.objet);
  await souffler();
  const chapeau = (() => {
    const g = groupe(0, 0.088, -0.018), c = [];
    for (let i = 0; i <= 8; i++) { const u = i / 8; c.push([Math.sin(u * 1.5) * 0.05 * u, u * 0.12 - u * u * 0.02, -u * u * 0.05]); }
    c.forEach(([x, y, z], i) => i < 8 && g.add(boule(0.056 * (1 - i / 9.5), C.rouge, x, y, z, 1, 0.75, 1)));
    g.add(piece(new THREE.TorusGeometry(0.056, 0.016, 10, 28), C.blanc, 0, -0.004, 0, PI / 2), boule(0.02, C.blanc, ...c[8]));
    return g;
  })();
  const couronne = groupe(0, 0.094, -0.018, piece(new THREE.TorusGeometry(0.05, 0.008, 8, 28), metal('#f0bb3c', 0.2), 0, 0, 0, PI / 2));
  for (let i = 0; i < 6; i++) couronne.add(piece(new THREE.ConeGeometry(0.016, 0.045, 8), metal('#f0bb3c', 0.2), Math.cos(i * 1.047) * 0.05, 0.022, Math.sin(i * 1.047) * 0.05));
  chapeau.visible = new Date().getMonth() === 11;
  couronne.visible = false;
  milo.tete.add(chapeau, couronne);
  let nuitVue = 0, caresses = 0;
  anime.push((t, dt) => vie.animer(t, dt, camera, nuitVue));
  zone('milo', [0, 0, 0], [0.55, 0.6, 0.75], () => { vie.caresser(); son.ronron?.(); coeurs(); if (++caresses >= 3) trouver('milo'); }, (z) => { z.position.copy(milo.objet.position).y += 0.25; z.rotation.y = milo.objet.rotation.y; z.updateMatrixWorld(); });
  zone('litiere', [-3.02, 0.45, 2.1], [0.65, 0.9, 0.65], () => { son.clic?.(); vie.aller('litiere', () => trouver('litiere')); });
  // petits cœurs qui montent quand on le caresse
  const forme = new THREE.Shape(); forme.moveTo(0, -0.05); forme.bezierCurveTo(-0.09, 0.01, -0.05, 0.075, 0, 0.032); forme.bezierCurveTo(0.05, 0.075, 0.09, 0.01, 0, -0.05);
  const lot = Array.from({ length: 5 }, () => { const c = new THREE.Mesh(new THREE.ShapeGeometry(forme), new THREE.MeshBasicMaterial({ color: '#ff5d6c', transparent: true, side: THREE.DoubleSide })); c.visible = false; c.userData.u = 1; scene.add(c); return c; });
  const coeurs = () => lot.forEach((c, i) => { c.userData = { u: -i * 0.14, x: Math.sin(i * 2.4) * 0.14 }; });
  anime.push((t, dt) => lot.forEach((c) => { const d = c.userData; if (d.u >= 1) { c.visible = false; return; } d.u += dt / 1.3; c.visible = d.u > 0; const h = milo.objet.position; c.position.set(h.x + d.x, h.y + 0.55 + d.u * 0.45, h.z + 0.1); c.lookAt(camera); c.material.opacity = 1 - Math.max(0, d.u) ** 2; }));
  anime.push(() => oeufs.forEach((z) => z.userData.suivi?.(z)));

  /* lumière : le jour et la nuit sont deux réglages entre lesquels on glisse */
  const soleil = new THREE.DirectionalLight('#fff', 1);
  soleil.position.set(6, 9.5, 5.5);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  Object.assign(soleil.shadow.camera, { left: -9.5, right: 9.5, top: 8, bottom: -8, near: 1, far: 28 });
  soleil.shadow.normalBias = 0.03;
  soleil.shadow.radius = 4;
  const ciel = new THREE.HemisphereLight('#fff', '#fff', 1);
  const point = (c, x, y, z, r) => { const l = new THREE.PointLight(c, 0, r, 1.5); l.position.set(x, y, z); scene.add(l); return l; };
  const lum = { lampe: point('#ffcf8a', -2.45, 1.38, -2.05, 4.5), ecran: point('#5a9cff', -1.6, 1.5, -1.6, 4), neon: point('#ff7a2e', -1.72, 2.3, -2.2, 3.2), atelier: point('#ffb067', 1.4, 2.5, 2.1, 4.5), rue: point('#ffc46b', 0.6, 0.9, 5.3, 4.5), salon: point('#ffb873', 1.3, 2.6, -0.4, 6.5) };
  const globe = new THREE.MeshStandardMaterial({ color: '#fff4d8', emissive: '#ffcf80', emissiveIntensity: 0 });
  for (const [x, z] of LAMPADAIRES) scene.add(boule(0.085, globe, x, SOL + 1.51, z));
  scene.add(soleil, soleil.target, ciel);
  scene.environmentIntensity = 0.4;

  const JOUR = { s: '#ffe9c6', si: 3, c1: '#eaf3ff', c2: '#d9bd96', ci: 1.5, e: 0.42 }, NUIT = { s: '#7f9cff', si: 0.7, c1: '#4660b8', c2: '#2a2650', ci: 0.75, e: 0.1 };
  const col = new THREE.Color();
  const nuit = (k = nuitVue) => {
    nuitVue = k;
    const mix = (c, a) => c.set(JOUR[a]).lerp(col.set(NUIT[a]), k), n = (a) => JOUR[a] + (NUIT[a] - JOUR[a]) * k, l = etat.lampe ?? k;
    mix(soleil.color, 's'); mix(ciel.color, 'c1'); mix(ciel.groundColor, 'c2');
    soleil.intensity = n('si'); ciel.intensity = n('ci'); scene.environmentIntensity = n('e');
    lum.lampe.intensity = 2.8 * l; lp.ampoule.emissiveIntensity = 3 * l;
    lum.ecran.intensity = 1.8 * k; lum.neon.intensity = 0.2 + 1.3 * k; lum.atelier.intensity = 6 * k; lum.rue.intensity = 7 * k; lum.salon.intensity = 10 * k;
    globe.emissiveIntensity = 2.6 * k;
    for (const x of vitres) x.emissiveIntensity = 1.1 * k;
  };
  nuit(0);
  zone('lampe', [-2.55, 1.2, -2.25], [0.4, 0.75, 0.4], () => { etat.lampe = (etat.lampe ?? (nuitVue > 0.5 ? 1 : 0)) ? 0 : 1; nuit(); son.clic?.(); trouver('lampe'); });

  /** Tous les secrets trouvés : une rame dorée sur le réseau, et une couronne pour Milo. */
  function feter() { couronne.visible = true; chapeau.visible = false; rames[0].dorer(); }

  return { scene, nuit, oeufs, vie, feter, animer(t, dt, reel, pos) { if (pos) camera.copy(pos); for (const f of anime) f(t, dt, reel); } };
}

/** Points d'intérêt : où regarder (`c`), d'où (`d` : direction et recul), la zone cliquable (`b` : taille) et l'étiquette (`e`). */
export const LIEUX = {
  tamtrambus: { c: [-1.35, 1.5, -2.2], d: [1.15, 0.55, 3.5], b: [1.45, 0.86, 0.3], e: [-1.7, 2.02, -2.2] },
  muscouns: { c: [1.62, 0.78, -1.2], d: [0.2, 1.65, 1.85], f: 60, b: [2.1, 2, 0.9], e: [2.45, 2.2, -1.3] },
  liftmaster: { c: [1.75, 0.8, 1.3], d: [1.9, 1.5, 4.2], b: [2.6, 1.7, 1.7], e: [2.2, 1.95, 1.35] },
  parcours: { c: [-3.4, 1.7, -0.4], d: [3.4, 0.5, 1.5], b: [0.3, 1.6, 1], e: [-3.4, 2.7, -0.55] },
  projets: { c: [-3.2, 1.5, 0.95], d: [4, 0.7, 1.7], b: [0.4, 1.3, 1.9], e: [-3.3, 2.75, 1.35] },
  contact: { c: [-2.4, 0.98, -1.85], d: [0.9, 1.0, 2], b: [0.3, 0.3, 0.3], e: [-2.55, 1.16, -1.8] },
};
