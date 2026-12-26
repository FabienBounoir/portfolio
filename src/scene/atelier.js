// Le garage de LiftMaster : trois ponts, des voitures qui passent, et un Raspberry Pi qu'on peut débrancher.
// Tout l'état vient de `garage` (voir garage.js) ; ici, on ne fait que le montrer.
import * as THREE from 'three';
import { PI, C, mat, mt, laque, metal, lueur, piece, boite, bloc, tube, boule, tour, cable, groupe, tourner, figer, figerSurPlace, ecran, affiche, ombre, police, feuillage, souffler } from './outils.js';
import { voiture, tonneau, pneu } from './decor.js';
import { creerMilo } from './milo.js';
import { MODELES } from '../garage.js';

const PONTS = [-1.95, 0, 1.95], FILE = 2.55, SORTIE = 3.4, R = 0.9, LOIN = 10, HAUT = 0.8, ROUE = 0.163, SOL = 0.045;
const VERT = '#2fbf6b', ORANGE = '#ff7a1a', ROUGE = '#e5484d';
const lisse = (u) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
/** 0 puis 1 puis 0 : monte de a à b, redescend de c à d. */
const plateau = (u, a, b, c, d) => lisse((u - a) / (b - a)) * (1 - lisse((u - c) / (d - c)));

/** De la rue (x0) au pont (xb), en suivant la voie `z` puis un virage : [x, z, cap]. */
function trajet(x0, xb, z, u) {
  const a = xb - R - x0, arc = (PI / 2) * R, s = u * (a + arc + z - R);
  if (s < a) return [x0 + s, z, 0];
  if (s < a + arc) { const k = (s - a) / R; return [xb - R + Math.sin(k) * R, z - R + Math.cos(k) * R, k]; }
  return [xb, z - R - (s - a - arc), PI / 2];
}

/* ---------- le lieu ---------- */

function lieu() {
  const g = groupe(), haut = mt('enduit', '#f2efe8'), bas = mt('enduit', '#35627c'), rail = laque(C.orange);
  // la rue, le trottoir, l'herbe
  g.add(bloc(40, 0.1, 30, mt('gazon', '#7fa653'), 0, -0.2, 0), bloc(40, 0.12, 1.95, mt('beton', '#565c66'), 0, -0.13, 2.98), bloc(40, 0.12, 0.9, mt('dalles', '#d8d3c8'), 0, -0.09, 4.42));
  for (let i = -9; i < 10; i++) g.add(bloc(0.8, 0.004, 0.06, C.blanc, i * 1.7, -0.01, 2.98));
  // dalle, murs, bandeau
  g.add(boite(8.4, 0.16, 4.2, mt('beton', '#c3c8cd'), 0, -0.16, -0.08, 0.02));
  g.add(bloc(8.4, 1.15, 0.14, bas, 0, 0, -2.12), bloc(8.4, 1.95, 0.14, haut, 0, 1.15, -2.12), bloc(8.4, 0.07, 0.16, C.orange, 0, 1.13, -2.12), boite(8.56, 0.12, 0.3, C.noir, 0, 3.1, -2.1, 0.02));
  for (const s of [-1, 1]) g.add(bloc(0.14, 1.15, 4.1, bas, s * 4.13, 0, -0.06), bloc(0.14, 1.95, 4.1, haut, s * 4.13, 1.15, -0.06), bloc(0.16, 0.07, 4.13, C.orange, s * 4.13, 1.13, -0.06), boite(0.3, 0.12, 4.2, C.noir, s * 4.13, 3.1, -0.06, 0.02));
  // les trois ponts : colonnes, embases, coffret, marquage au sol
  PONTS.forEach((x) => {
    for (const s of [-1, 1]) {
      g.add(boite(0.24, 0.02, 0.5, C.noir, x + s * 0.68, 0, 0, 0.005), boite(0.13, 1.72, 0.22, rail, x + s * 0.71, 0.02, 0, 0.018), bloc(0.02, 1.6, 0.08, C.noir, x + s * 0.638, 0.08, 0), boite(0.17, 0.05, 0.26, C.noir, x + s * 0.71, 1.74, 0, 0.01));
      g.add(bloc(0.05, 0.004, 2.5, '#f3c12f', x + s * 0.86, 0, 0.35));
    }
    g.add(boite(0.1, 0.26, 0.14, C.gris, x + 0.83, 0.95, 0, 0.015), boule(0.022, C.rouge, x + 0.83, 1.05, 0.075), boule(0.018, lueur('#5ec26a', 1.4), x + 0.83, 1.15, 0.075));
  });
  // servantes d'atelier, entre les ponts
  for (const [x, z, c] of [[-0.975, -1.45, C.rouge], [2.95, -1.45, C.bleu]]) {
    g.add(boite(0.48, 0.62, 0.32, laque(c), x, 0.07, z, 0.015), boite(0.5, 0.02, 0.34, C.noir, x, 0.69, z, 0.006));
    for (let i = 0; i < 5; i++) g.add(bloc(0.42, 0.012, 0.014, metal(), x, 0.17 + i * 0.112, z + 0.165));
    for (const dx of [-0.18, 0.18]) g.add(tourner(tube(0.036, 0.03, C.noir), PI / 2)), g.children.at(-1).position.set(x + dx, 0.036, z + 0.1);
  }
  g.add(boite(0.13, 0.08, 0.1, C.orange, 2.85, 0.71, -1.45, 0.01), tourner(bloc(0.24, 0.02, 0.03, metal(), 3.05, 0.71, -1.42), 0, 0.5));
  // rayonnage de pneus au fond à gauche, piles, bidon, compresseur, cône
  for (const y of [0.35, 1.0, 1.65]) g.add(bloc(1.15, 0.035, 0.42, metal(C.gris, 0.5), -3.4, y, -1.8));
  for (const x of [-3.96, -2.84]) for (const z of [-1.62, -1.98]) g.add(bloc(0.04, 2.2, 0.04, C.bleu, x, 0, z));
  for (const y of [0.385, 1.035, 1.685]) for (let i = 0; i < 6; i++) { const p = pneu(0, 0, 0); p.rotation.set(0.0, 0, PI / 2); p.position.set(-3.84 + i * 0.176, y + 0.19, -1.8); g.add(p); }
  for (let i = 0; i < 4; i++) g.add(pneu(3.72, 0.07 + i * 0.125, -1.7));
  for (let i = 0; i < 2; i++) g.add(pneu(3.3, 0.07 + i * 0.125, -1.75));
  g.add(tourner(tube(0.17, 0.6, laque(C.rouge)), 0, 0, PI / 2), tube(0.05, 0.14, C.noir, 1.0, 0.47, -1.7), boite(0.2, 0.16, 0.16, C.gris, 0.82, 0.47, -1.7, 0.02));
  g.children.at(-3).position.set(0.95, 0.32, -1.7);
  for (const dx of [-0.2, 0.2]) g.add(bloc(0.03, 0.2, 0.24, C.noir, 0.95 + dx, 0, -1.7));
  g.add(cable([[1.2, 0.35, -1.7], [1.42, 0.1, -1.5], [1.2, 0.02, -1.2], [0.98, 0.02, -0.9], [1.1, 0.02, -0.6]], 0.012, '#f3c12f'));
  for (const [x, z] of [[-4.0, 2.35], [4.0, 2.35]]) g.add(tour([[0.1, 0], [0.1, 0.015], [0.06, 0.018], [0.015, 0.25], [0, 0.25]], C.orange, x, -0.02, z), tour([[0.052, 0.075], [0.037, 0.14]], C.blanc, x, -0.018, z));
  // panneau d'outils, mur de gauche
  g.add(bloc(0.03, 0.85, 1.35, mt('bois', C.boisClair), -4.045, 1.42, 0.0));
  for (let i = 0; i < 6; i++) g.add(tourner(tube(0.014, 0.28 + (i % 3) * 0.08, metal(), 0, 0, 0, 0.014, 8), 0), piece(new THREE.TorusGeometry(0.032, 0.013, 8, 16, 5), metal(), -4.01, 1.98 - (i % 3) * 0.08, -0.52 + i * 0.13, 0, PI / 2)), g.children.at(-2).position.set(-4.01, 1.8, -0.52 + i * 0.13);
  g.add(boite(0.05, 0.1, 0.3, C.rouge, -4.0, 1.52, 0.35, 0.02), boite(0.04, 0.3, 0.05, mt('bois', C.bois), -4.01, 1.6, 0.52, 0.01), boite(0.05, 0.07, 0.17, metal(), -4.01, 1.88, 0.52, 0.01));
  // l'établi du Raspberry Pi
  g.add(boite(0.75, 0.07, 1.75, mt('bois', C.boisClair), -3.68, 0.8, 1.02, 0.012), boite(0.62, 0.62, 0.5, laque(C.bleu), -3.7, 0.1, 0.5, 0.015));
  for (let i = 0; i < 3; i++) g.add(bloc(0.014, 0.16, 0.44, '#0b6cbc', -3.387, 0.15 + i * 0.185, 0.5), bloc(0.02, 0.014, 0.2, metal(), -3.375, 0.27 + i * 0.185, 0.5));
  for (const z of [1.8]) for (const x of [-3.96, -3.38]) g.add(bloc(0.06, 0.8, 0.06, C.noir, x, 0, z));
  // l'accueil : comptoir, PC, fauteuil, plante
  g.add(boite(1.0, 0.06, 0.62, mt('bois', C.boisClair), 3.5, 0.86, 1.15, 0.015), boite(0.94, 0.86, 0.06, laque('#f4f1ea'), 3.5, 0, 1.38, 0.01), boite(0.06, 0.86, 0.5, C.blanc, 3.05, 0, 1.12, 0.01), bloc(0.95, 0.06, 0.012, C.orange, 3.5, 0.62, 1.416));
  g.add(tour([[0, 0], [0.12, 0], [0.15, 0.24], [0.13, 0.24], [0.12, 0.2], [0, 0.2]], C.blanc, 3.82, 0, 0.35), feuillage(0.26, C.pin, 3.82, 0.62, 0.35, 1, 1.7, 1));
  // néons au plafond, près du mur du fond
  for (const x of [-2.6, 2.6]) g.add(boite(1.4, 0.04, 0.08, lueur('#fff6e0', 1.3), x, 2.96, -1.78, 0.015), bloc(0.02, 0.12, 0.02, C.noir, x, 3.0, -1.78));
  // dehors : haies, cyprès, bosquets
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) g.add(feuillage(0.42, C.pin, s * (4.95 + i * 0.75), 0.18, 1.35 + (i % 2) * 0.12, 1.1, 0.95, 0.8));
    for (const [x, z, h] of [[5.2, -0.9, 1.5], [6.3, -1.9, 1.9], [7.6, -0.4, 1.35]]) g.add(tube(0.06, 0.4, C.terre, s * x, -0.1, z), feuillage(0.42, C.cypres, s * x, h + 0.1, z, 1, h * 2, 1));
  }
  return g;
}

/** Bras et chariots d'un pont : ils s'ouvrent pour laisser entrer la voiture, puis la portent. */
function pont(x) {
  const g = groupe(x, 0, 0), bras = [], noir = mat('#2a2e36', { roughness: 0.5, metalness: 0.4 });
  for (const s of [-1, 1]) {
    g.add(figerSurPlace(groupe(s * 0.6, 0.02, 0, boite(0.09, 0.2, 0.2, noir, 0, 0, 0, 0.012))));
    for (const d of [-1, 1]) {
      const b = figerSurPlace(groupe(s * 0.57, 0.035, d * 0.05, boite(0.36, 0.03, 0.055, noir, 0.17, 0, 0, 0.01), tube(0.042, 0.035, C.noir, 0.33, 0.012, 0)));
      b.userData = { ouvert: -d * PI / 2 * 0.96, ferme: s < 0 ? -d * 0.72 : -d * (PI - 0.72) };
      bras.push(b);
      g.add(b);
    }
  }
  return { g, poser(h, k) { g.position.y = h; for (const b of bras) b.rotation.y = b.userData.ouvert + (b.userData.ferme - b.userData.ouvert) * k; } };
}

/** Un modèle de caisse, repeint et étiré pour chaque voiture. */
function fabrique() {
  const caisse = voiture(true), peinture = laque('#3f8fcf'), roue = figer(tonneau(0, 0, 0, 1));
  return (v) => {
    const g = groupe(), corps = caisse.clone(), roues = [];
    corps.position.set(0, 0, 0);
    corps.scale.set(...v.carrure);
    corps.traverse((m) => { if (m.material === peinture) m.material = laque(v.couleur); });
    g.add(corps);
    for (const x of [0.47, -0.47]) for (const z of [-1, 1]) {
      const pivot = groupe(x * v.carrure[0], 0.12, z * 0.285), r = roue.clone();
      pivot.add(r);
      pivot.userData = { x: pivot.position.x, z, r };
      roues.push(pivot);
      g.add(pivot);
    }
    return { g, roues, x: -LOIN, s: null };
  };
}

/* ---------- écrans ---------- */

const heure = () => new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format();
/** L'image d'un poste : ce qu'il a reçu en dernier, et ce qu'il fait quand le serveur ne répond plus. */
const tableau = (poste, { clair, lignes, titre }) => (c, L, H, dt, t) => {
  const { ponts, file } = poste.vu, e = L / 1024, k = lignes ? 1.55 : 1, encre = clair ? '#16202e' : '#fff', m = 26 * e * k, tete = 84 * e * k, pied = 92 * e * k;
  c.globalAlpha = 1;
  c.textBaseline = 'middle';
  c.fillStyle = clair ? '#eef1f5' : '#0f172a'; c.fillRect(0, 0, L, H);
  c.fillStyle = encre; c.textAlign = 'left'; c.font = police(42 * e * k, 800); c.fillText(titre, m, tete / 2 + 4 * e);
  c.textAlign = 'right'; c.font = police(42 * e * k, 600); c.fillText(heure(), L - m, tete / 2 + 4 * e);
  if (poste.etat !== 'ok') c.globalAlpha = 0.4;
  const l = lignes ? L - 2 * m : (L - 4 * m) / 3, h = lignes ? (H - tete - pied - 2 * m * 0.6) / 3 : H - tete - pied;
  ponts.forEach((p, i) => {
    const x = lignes ? m : m + i * (l + m), y = tete + (lignes ? i * (h + m * 0.6) : 0), teinte = p ? ORANGE : VERT, n = lignes ? h : 118 * e;
    c.fillStyle = clair ? '#fff' : '#1e293b'; c.beginPath(); c.roundRect(x, y, l, h, 20 * e); c.fill();
    c.fillStyle = teinte; c.beginPath(); c.roundRect(x, y, lignes ? n : l, lignes ? h : n, 20 * e); c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = police((lignes ? h * 0.62 : 92 * e), 800); c.fillText(i + 1, x + (lignes ? n : l) / 2, y + (lignes ? h : n) / 2 + 6 * e);
    c.fillStyle = encre;
    if (lignes) { c.textAlign = 'left'; c.font = police(h * 0.33, 800); c.fillText(p?.nom ?? 'Libre', x + n + m * 0.7, y + h * 0.33); c.font = police(h * 0.24, 500); c.fillText(p?.travail ?? 'Prêt', x + n + m * 0.7, y + h * 0.7, l - n - m); return; }
    const milieu = y + n + (h - n) / 2;
    c.font = police(58 * e, 800); c.fillText(p?.nom ?? 'Libre', x + l / 2, milieu - 26 * e, l - m);
    c.font = police(36 * e, 500); c.fillText(p?.travail ?? 'Prêt', x + l / 2, milieu + 34 * e, l - m);
  });
  c.globalAlpha = 1;
  c.textAlign = 'left'; c.font = police(36 * e * k, 700);
  const y = H - pied / 2 + 4 * e;
  if (poste.etat === 'ok') { c.fillStyle = encre; c.fillText(file.length ? `En attente : ${file.join(', ')}` : 'Personne en attente', m, y, L - 2 * m); return; }
  c.fillStyle = poste.etat === 'perdu' ? ROUGE : ORANGE; c.fillRect(0, H - pied + 10 * e, L, pied);
  c.fillStyle = '#fff';
  c.fillText(poste.etat === 'perdu' ? `Connexion perdue, essai ${poste.essai} sur 5` : `Je cherche le serveur${'.'.repeat(1 + (Math.floor(t * 2) % 3))}`, m, y, L - 2 * m);
};

/* ---------- assemblage ---------- */

export const creerAtelier = (garage, immobile) => async ({ son = {} } = {}) => {
  const scene = new THREE.Scene(), oeufs = [], anime = [], camera = new THREE.Vector3(3, 5, 16);
  const zone = (nom, [x, y, z], [w, h, d], agir) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d)); m.position.set(x, y, z); m.updateMatrixWorld(); m.userData = { nom, agir }; oeufs.push(m); };
  scene.add(figer(lieu()));
  await souffler();
  for (const o of [[1.1, 2.1, -3.68, 1.0], [1.5, 1.0, 3.5, 1.2], [1.6, 0.9, -3.4, -1.7], [0.8, 0.6, -0.975, -1.4], [0.8, 0.6, 2.95, -1.4], [0.9, 0.7, 3.65, -1.6]]) scene.add(ombre(...o));

  // le nom de l'atelier, et les numéros au mur et au sol
  const decal = (w, h, x, y, z, peindre, sol) => { const a = affiche(w, h, 256, peindre, { transparent: true }); a.position.set(x, y, z); if (sol) a.rotation.x = -PI / 2; scene.add(a); };
  const chiffre = (n, c) => (x, L, H) => { x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = police(H * 0.95, 900); x.fillText(n, L / 2, H * 0.55); };
  PONTS.forEach((x, i) => decal(0.62, 0.62, x, 0.006, 1.5, chiffre(i + 1, '#f3c12f'), true));
  decal(0.85, 0.24, 3.5, 0.36, 1.415, (c, L, H) => { c.fillStyle = '#16202e'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = police(H * 0.8, 800); c.fillText('Accueil', L / 2, H * 0.55); });

  /* les trois écrans */
  const cadres = groupe(0, 0, 0,
    boite(2.86, 1.42, 0.07, C.noir, 0, 1.44, -2.0, 0.02),
    boite(0.7, 0.46, 0.035, C.noir, 3.42, 1.02, 1.08, 0.012), tube(0.025, 0.16, metal(), 3.42, 0.9, 1.05), boite(0.26, 0.014, 0.18, metal(), 3.42, 0.92, 1.08, 0.005));
  scene.add(figer(cadres));
  const tele = ecran(2.76, 1.32, 1024, 6, tableau(garage.postes[0], { titre: 'Atelier' }), { toneMapped: false });
  tele.position.set(0, 2.15, -1.96);
  const pc = ecran(0.66, 0.42, 640, 6, tableau(garage.postes[1], { titre: 'Accueil', clair: true }), { toneMapped: false });
  pc.position.set(3.42, 1.25, 1.1);
  // la tablette, sur son pied, entre les ponts 2 et 3
  const pied = groupe(0.975, 0, 1.0, boite(0.3, 0.02, 0.3, C.noir, 0, 0, 0, 0.008), tube(0.02, 0.92, metal(), 0, 0.02, 0));
  const tablette = groupe(0.975, 1.14, 1.03, figer(boite(0.5, 0.66, 0.03, C.noir, 0, -0.33, 0, 0.02))), dalle = ecran(0.45, 0.61, 384, 6, tableau(garage.postes[2], { titre: 'Atelier', lignes: true }), { toneMapped: false });
  dalle.position.z = 0.017;
  tablette.rotation.x = -0.3;
  tablette.add(dalle);
  scene.add(figer(pied), tele, pc, tablette);
  anime.push(...[tele, pc, dalle].map((e) => e.userData.anime));

  /* le Raspberry Pi : posé sur un pupitre, branché au mur */
  const pi = groupe(-3.6, 0.93, 1.02);
  pi.rotation.set(0.5, 0.42, 0, 'YXZ');
  const plan = [boite(0.56, 0.02, 0.38, '#1f8a43', 0, 0, 0, 0.006), boite(0.62, 0.03, 0.44, mat('#e9e6df'), 0, -0.035, 0, 0.012), bloc(0.1, 0.02, 0.1, '#23262c', -0.06, 0.02, 0.0), bloc(0.07, 0.012, 0.07, metal(), -0.06, 0.04, 0.0), bloc(0.07, 0.016, 0.09, '#23262c', 0.08, 0.02, 0.0), bloc(0.36, 0.026, 0.03, '#17191d', -0.06, 0.02, -0.16)];
  for (let i = 0; i < 18; i++) plan.push(bloc(0.006, 0.02, 0.006, C.or, -0.225 + i * 0.0194, 0.046, -0.167), bloc(0.006, 0.02, 0.006, C.or, -0.225 + i * 0.0194, 0.046, -0.153));
  for (const z of [-0.12, 0, 0.12]) plan.push(bloc(0.12, 0.08, 0.09, metal(), 0.23, 0.02, z), bloc(0.004, 0.03, 0.07, z ? '#2b6fd6' : '#15171a', 0.291, 0.045, z));
  plan.push(bloc(0.06, 0.02, 0.04, metal(), -0.2, 0.02, 0.18));
  pi.add(figer(groupe(0, 0, 0, ...plan)));
  const diode = new THREE.MeshStandardMaterial({ color: '#123', emissive: VERT, emissiveIntensity: 0 }), eclat = new THREE.PointLight(VERT, 0, 1.6, 1.6);
  const led = boule(0.022, diode, -0.22, 0.036, 0.09);
  eclat.position.set(-0.22, 0.16, 0.12);
  pi.add(led, eclat);
  scene.add(pi, figer(groupe(0, 0, 0, tourner(boite(0.4, 0.14, 0.05, C.noir, -3.65, 0.87, 0.93, 0.01), 0, 0.42), boite(0.03, 0.26, 0.2, C.blanc, -4.045, 1.3, 1.02, 0.012), bloc(0.02, 0.12, 0.12, '#dcd8cf', -4.028, 1.37, 1.02), ...[-0.028, 0.028].map((d) => bloc(0.02, 0.022, 0.022, C.noir, -4.026, 1.419, 1.02 + d)))));
  const fiche = figerSurPlace(groupe(0, 0, 0, tourner(tube(0.05, 0.1, C.noir), 0, 0, PI / 2), boite(0.06, 0.11, 0.11, C.noir, 0.06, -0.055, 0, 0.02), bloc(0.06, 0.014, 0.014, metal(), -0.08, -0.007, 0.028), bloc(0.06, 0.014, 0.014, metal(), -0.08, -0.007, -0.028)));
  const cordon = new THREE.Mesh(new THREE.BufferGeometry(), mat(C.orange, { roughness: 0.5 }));
  cordon.castShadow = true;
  scene.add(fiche, cordon);
  let arrache = garage.serveur === 'coupe' ? 1 : 0, dessine = -1;
  const prise = new THREE.Vector3(-3.93, 1.43, 1.02), tombe = new THREE.Vector3(-3.55, 0.93, 1.62);
  const tirer = () => {
    if (dessine === arrache) return;
    dessine = arrache;
    // la fiche sort d'un coup sec, puis retombe sur l'établi
    const a = lisse(arrache / 0.3), b = lisse((arrache - 0.25) / 0.75);
    fiche.position.copy(prise).setX(prise.x + a * 0.28).lerp(tombe, b);
    fiche.position.y += Math.sin(b * PI) * 0.22;
    fiche.rotation.set(0, b * 0.35, -b * 0.12);
    const f = fiche.position, sortie = new THREE.Vector3(0.09, 0, 0).applyEuler(fiche.rotation).add(f), p = new THREE.Vector3(-0.2, 0.03, 0.2);
    pi.updateMatrixWorld();
    pi.localToWorld(p);
    const loin = new THREE.Vector3(0.12, 0, 0).applyEuler(fiche.rotation).add(sortie), avant = new THREE.Vector3(-0.2, 0.0, 0.34);
    pi.localToWorld(avant);
    cordon.geometry.dispose();
    cordon.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([sortie, loin.setY(Math.max(0.89, loin.y - 0.06)), avant.setY(0.9), p]), 36, 0.014, 8);
  };
  anime.push((t, dt) => {
    const but = garage.serveur === 'coupe' ? 1 : 0;
    arrache = immobile ? but : arrache + Math.sign(but - arrache) * Math.min(Math.abs(but - arrache), dt / 0.7);
    tirer();
    const vif = garage.serveur === 'coupe' ? 0 : garage.serveur === 'demarre' ? +(immobile || t % 0.3 < 0.15) : 0.75 + 0.25 * Math.sin(t * 5);
    diode.emissiveIntensity = vif * 2.4;
    eclat.intensity = vif * 0.5;
  });

  /* le réseau : un fil de lumière vers chaque écran, où passent les messages ; sinon, l'écran appelle */
  const V = (x, y, z) => new THREE.Vector3(x, y, z), source = V(-3.55, 1.12, 1.05);
  // [par où passe le fil, centre de l'écran, taille de l'appel]
  const liens = [[[V(-3.7, 2.3, 0.1), V(-2.6, 3.1, -1.4), V(-0.9, 2.86, -1.94)], V(0, 2.15, -1.9), 1.75], [[V(-3.85, 2.6, 0.2), V(-2.4, 3.5, -1.6), V(1.2, 3.62, -1.8), V(3.5, 2.9, -0.6), V(3.42, 1.5, 1.08)], V(3.42, 1.25, 1.14), 0.85], [[V(-2.6, 1.75, 1.35), V(-0.6, 1.95, 1.5), V(0.975, 1.46, 0.98)], V(0.975, 1.14, 1.08), 0.75]].map(([points, c, ampleur], i) => {
    const courbe = new THREE.CatmullRomCurve3([source, ...points]);
    const fil = new THREE.Mesh(new THREE.TubeGeometry(courbe, 80, 0.011, 6), new THREE.MeshBasicMaterial({ color: '#35d07f', transparent: true, opacity: 0.55, toneMapped: false })), total = fil.geometry.index.count;
    const grains = [0, 0.5].map(() => new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), new THREE.MeshBasicMaterial({ color: '#8dffc0', toneMapped: false })));
    const ondes = [0, 0.5].map(() => { const o = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56), new THREE.MeshBasicMaterial({ color: ORANGE, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); o.position.copy(c); return o; });
    scene.add(fil, ...grains, ...ondes);
    let k = 1;
    return (t, dt) => {
      const p = garage.postes[i], ok = p.etat === 'ok' && garage.serveur === 'marche';
      k = immobile ? +ok : THREE.MathUtils.damp(k, +ok, ok ? 5 : 9, dt);
      fil.visible = k > 0.01;
      fil.geometry.setDrawRange(0, Math.floor((total / 36) * k) * 36);
      grains.forEach((g, j) => { const u = (t * 0.42 + i * 0.21 + j / 2) % 1; g.visible = k > 0.98; courbe.getPointAt(u, g.position); });
      ondes.forEach((o, j) => { const u = (t * 0.6 + i * 0.17 + j / 2) % 1; o.visible = p.etat === 'cherche'; o.scale.setScalar(ampleur * (0.78 + u * 0.5)); o.material.opacity = Math.sin(u * PI) * 0.8; o.lookAt(camera); });
    };
  });
  anime.push(...liens);

  /* les ponts et les voitures */
  const bras = PONTS.map(pont), construire = fabrique(), voitures = new Map();
  scene.add(...bras.map((b) => b.g));
  await souffler();
  anime.push((t, dt) => {
    const leves = PONTS.map(() => [0, 0]);
    let place = 0;
    for (const v of garage.voitures) {
      let o = voitures.get(v);
      if (!o) { o = construire(v); voitures.set(v, o); scene.add(o.g); }
      const u = immobile ? 1 : v.u, xb = PONTS[v.pont];
      let x, z = FILE, cap = 0, h = 0, geste = 0;
      if (v.etat === 'arrive' || v.etat === 'file') {
        const but = -3.35 - 1.9 * place++;
        o.x = x = immobile ? but : o.x + Math.min(Math.max(0, but - o.x), Math.min(4.2, (but - o.x) * 2.6 + 0.15) * dt);
      } else if (v.etat === 'entre') [x, z, cap] = trajet(o.x, xb, FILE, lisse(u));
      else if (v.etat === 'sort') {
        if (u < 0.5) [x, z, cap] = trajet(xb - R, xb, SORTIE, 1 - lisse(u * 2));
        else [x, z] = [xb - R + (u * 2 - 1) ** 1.8 * (LOIN + 3 - xb), SORTIE];
      } else {
        [x, z, cap] = [xb, 0, PI / 2];
        const k = v.etat === 'monte' ? u : v.etat === 'descend' ? 1 - u : v.etat === 'travail' ? 1 : 0;
        h = lisse((k - 0.28) / 0.72) * HAUT;
        leves[v.pont] = [h, lisse(k / 0.25)];
        geste = v.etat === 'travail' ? v.u : 0;
      }
      // ce que les roues ont parcouru, dans le sens de la voiture
      const route = o.s ? (x - o.s[0]) * Math.cos(cap) - (z - o.s[1]) * Math.sin(cap) : 0;
      o.s = [x, z];
      o.g.position.set(x, (z > 2.02 ? -0.01 : 0) + SOL + h, z);
      o.g.rotation.y = cap;
      o.roues.forEach((r, i) => {
        const d = r.userData, otee = { avant: i < 2, quatre: true, une: i === 1 }[v.geste] ? plateau(geste, 0.06, 0.2, 0.74, 0.9) : 0;
        const cote = Math.min(1, otee / 0.4), chute = lisse((otee - 0.35) / 0.65);
        r.position.set(d.x * (1 + chute * 0.42), 0.12 - chute * h, d.z * (0.285 + cote * 0.16 + chute * 0.12));
        r.rotation.y = v.geste === 'geometrie' && i < 2 ? Math.sin(geste * 26) * 0.42 * plateau(geste, 0.05, 0.1, 0.85, 0.95) : 0;
        d.r.rotation.z -= route / ROUE + (v.geste === 'equilibre' ? plateau(geste, 0.05, 0.25, 0.75, 0.95) * 16 * dt : 0);
      });
    }
    for (const [v, o] of voitures) if (!garage.voitures.includes(v)) { scene.remove(o.g); voitures.delete(v); }
    bras.forEach((b, i) => b.poser(...leves[i]));
  });

  /* Milo surveille le Raspberry Pi */
  const milo = creerMilo(), w = new THREE.Vector3(), pose = { pose: 'assis', sec: immobile };
  milo.objet.position.set(-3.62, 0.87, 0.42);
  milo.objet.rotation.y = 0.75;
  scene.add(milo.objet);
  let regard = 0;
  anime.push((t, dt) => {
    const panne = garage.serveur !== 'marche';
    milo.tete.getWorldPosition(w).negate().add(panne ? fiche.position : camera);
    const vise = Math.max(-1.1, Math.min(1.1, Math.atan2(w.x, w.z) - 0.75));
    regard = immobile ? vise : THREE.MathUtils.damp(regard, vise, 5, dt);
    pose.lacet = regard;
    pose.tangage = panne ? 0.35 : -0.1;
    milo.animer(t, dt, pose);
  });

  zone('pi', [-3.65, 1.12, 1.15], [0.85, 0.75, 0.95], () => { son.clic?.(); garage.basculer(); });
  PONTS.forEach((x, i) => zone('pont', [x, 0.85, 0], [1.5, 1.7, 1.6], () => { son.clic?.(); garage.liberer(i); }));

  /* lumière */
  const soleil = new THREE.DirectionalLight('#ffe9c6', 3), ciel = new THREE.HemisphereLight('#eaf3ff', '#d9bd96', 1.4);
  soleil.position.set(6.5, 9, 9);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  Object.assign(soleil.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 26 });
  soleil.shadow.normalBias = 0.03;
  soleil.shadow.radius = 4;
  scene.add(soleil, soleil.target, ciel);
  const plafonniers = PONTS.map((x) => { const l = new THREE.PointLight('#ffe2b0', 0, 6.5, 1.4); l.position.set(x * 1.35, 2.7, 0.7); scene.add(l); return l; });
  const JOUR = { s: '#ffe9c6', si: 2.7, c1: '#eaf3ff', c2: '#d9bd96', ci: 1.5, e: 0.42, l: 1.2 }, NUIT = { s: '#7f9cff', si: 0.5, c1: '#4660b8', c2: '#2a2650', ci: 0.75, e: 0.12, l: 9 }, col = new THREE.Color();
  const nuit = (k) => {
    const n = (a) => JOUR[a] + (NUIT[a] - JOUR[a]) * k, mix = (c, a) => c.set(JOUR[a]).lerp(col.set(NUIT[a]), k);
    mix(soleil.color, 's'); mix(ciel.color, 'c1'); mix(ciel.groundColor, 'c2');
    soleil.intensity = n('si'); ciel.intensity = n('ci'); scene.environmentIntensity = n('e');
    for (const l of plafonniers) l.intensity = n('l');
  };
  nuit(0);

  return {
    scene, oeufs, nuit,
    /** Où accrocher les étiquettes : le serveur, puis les trois écrans. */
    reperes: [new THREE.Vector3(-3.6, 1.86, 1.05), new THREE.Vector3(0, 2.98, -2), new THREE.Vector3(3.42, 1.62, 1.08), new THREE.Vector3(0.975, 1.6, 0.95)],
    animer(t, dt, reel, pos) { if (pos) camera.copy(pos); for (const f of anime) f(t, dt, reel); },
  };
};
