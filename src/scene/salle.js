// La salle de Muscouns : trois postes, un mannequin qui fait la série, et la montre qui la compte.
// Le geste vient du signal simulé (repetitions.js), celui-là même que reçoit le compteur.
import * as THREE from 'three';
import { PI, C, mat, mt, laque, metal, lueur, piece, boite, bloc, tube, boule, tour, groupe, tourner, figer, ombre, police, feuillage, souffler } from './outils.js';
import { disque } from './decor.js';
import { montre } from './index.js';
import { creerMilo } from './milo.js';
import { mannequin } from './mannequin.js';
import { HZ } from '../repetitions.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { damp, lerp, clamp } = THREE.MathUtils;
const lisse = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };
/** Les trois postes : leur place dans la salle, le cap du mannequin, les muscles qui travaillent, et où se met Milo. */
export const POSTES = {
  curl: { x: 0, cap: 0.42, nom: 'Curl', charge: '8 × 14 kg', muscles: { biceps: 1, 'avant-bras': 0.7 }, milo: [-1.32, 0.5, -0.42, 0.75] },
  developpe: { x: 5.2, cap: 0.62, nom: 'Développé couché', charge: '8 × 60 kg', muscles: { pecs: 1, triceps: 0.8, epaules: 0.6 }, milo: [-1.42, 0, 0.55, 0.9] },
  presse: { x: -5.2, cap: 1.22, nom: 'Presse à cuisses', charge: '8 × 120 kg', muscles: { quadriceps: 1, fessiers: 0.8, mollets: 0.35 }, milo: [-1.5, 0, 0.5, 0.95], montre: 1.75 },
};
const PENTE = V(0, Math.SQRT1_2, Math.SQRT1_2); // les rails de la presse

const barreau = (r, a, b, c) => { const d = b.clone().sub(a), m = piece(new THREE.CylinderGeometry(r, r, d.length(), 16), c); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return m; };
const couche = (o, x, y, z) => { o.rotation.z = PI / 2; o.position.set(x, y, z); return o; };

/* ---------- le lieu ---------- */

function lieu() {
  const g = groupe(), fer = mat('#2a2d34', { roughness: 0.45, metalness: 0.5 }), cuir = mat('#17181c', { roughness: 0.5 });
  g.add(bloc(40, 0.1, 16, mt('gomme', '#4a4d55'), 0, -0.1, 2), bloc(40, 6, 0.1, mt('enduit', '#3d4650'), 0, 0, -2.05));
  // soubassement en tasseaux de noyer, coiffé d'une ligne de lumière
  g.add(bloc(40, 1.12, 0.02, '#15110f', 0, 0, -1.99));
  for (let i = 0; i < 260; i++) g.add(bloc(0.04, 1.12, 0.025, mt('bois', '#7a4c2f'), -9.1 + i * 0.07, 0, -1.975));
  g.add(bloc(40, 0.03, 0.05, lueur('#ffc65c', 1.5), 0, 1.13, -1.97), bloc(40, 0.05, 0.03, C.noir, 0, 0, -1.955));
  // un plateau de bois par poste
  for (const { x } of Object.values(POSTES)) g.add(boite(3.0, 0.03, 2.1, C.noir, x, -0.012, 0.05, 0.01), boite(2.9, 0.03, 2.0, mt('parquet', '#c99f6d'), x, -0.006, 0.05, 0.008));
  // le logo de l'app au mur, aux cotes de son icône
  const logo = groupe(-1.0, 1.42, -1.95), or = metal('#e0bd76', 0.35), e = 0.0082;
  for (const [x, y, w, h] of [[0, 38, 14, 24], [10, 15, 22, 70], [86, 38, 14, 24], [68, 15, 22, 70]]) logo.add(boite(w * e, h * e, 0.07, or, (x + w / 2 - 50) * e, (100 - y - h) * e, 0, 0.03));
  const p = [V(21, 23), V(50, 56), V(79, 23)].map((q) => V((q.x - 50) * e, (100 - q.y) * e, 0));
  for (const [a, b] of [[p[0], p[1]], [p[1], p[2]]]) { const l = a.distanceTo(b), m = boite(0.13, l + 0.13, 0.066, or, 0, 0, 0, 0.032); m.position.copy(a).lerp(b, 0.5); m.rotation.z = Math.atan2(a.x - b.x, b.y - a.y); logo.add(m); }
  g.add(logo);
  // râteliers d'haltères contre le mur, entre les postes
  for (const x of [2.55, -2.55]) {
    for (const y of [0.42, 0.82]) {
      g.add(tourner(boite(1.5, 0.03, 0.3, fer, 0, 0, 0, 0.006), 0.28)); g.children.at(-1).position.set(x, y, -1.68);
      for (let i = 0; i < 6; i++) { const r = 0.05 + i * 0.006; g.add(...haltere(r, i % 2 ? C.noir : C.gris).map((m) => { m.position.applyAxisAngle(V(0, 1, 0), PI / 2).add(V(x - 0.62 + i * 0.25, y + 0.03 + r, -1.66)); m.rotation.set(PI / 2, 0, 0); return m; })); }
    }
    for (const s of [-0.72, 0.72]) g.add(boite(0.05, 0.95, 0.3, fer, x + s, 0, -1.7, 0.008));
  }
  // disques rangés debout, kettlebells, plante
  for (const x of [-7.9, 3.3]) for (let i = 0; i < 4; i++) { const d = disque([0.25, 0.25, 0.2, 0.16][i], 0.05, laque([C.noir, C.rouge, C.bleu, C.or][i]), 0); d.position.set(x + i * 0.11, [0.25, 0.25, 0.2, 0.16][i], -0.95); g.add(d); }
  for (const [x, z, s, c] of [[1.95, -1.25, 1, C.orange], [2.22, -1.2, 0.85, C.anis], [-3.5, -1.2, 1, C.bleu]]) g.add(boule(0.1 * s, laque(c), x, 0.095 * s, z), piece(new THREE.TorusGeometry(0.055 * s, 0.014 * s, 10, 24), metal(), x, 0.2 * s, z));
  for (const x of [-1.85, 7.4]) g.add(tour([[0, 0], [0.14, 0], [0.18, 0.32], [0.16, 0.32], [0.14, 0.28], [0, 0.28]], '#e9e4da', x, 0, -1.5), feuillage(0.3, C.pin, x, 0.68, -1.5, 1, 1.5, 1));

  // poste 1 : la caisse de saut, où Milo se pose
  g.add(boite(0.55, 0.5, 0.45, mt('bois', C.boisClair), -1.32, 0.02, -0.42, 0.012));

  // poste 2 : banc et chandelles
  const b = groupe(POSTES.developpe.x, 0.02, 0);
  b.rotation.y = POSTES.developpe.cap;
  b.add(boite(0.3, 0.085, 1.12, cuir, 0, 0.36, -0.14, 0.035), bloc(0.305, 0.02, 0.05, C.or, 0, 0.385, 0.32), boite(0.07, 0.05, 1.0, fer, 0, 0.31, -0.14, 0.01));
  for (const z of [0.3, -0.58]) b.add(boite(0.06, 0.31, 0.06, fer, 0, 0, z, 0.008), boite(0.46, 0.05, 0.06, fer, 0, 0, z, 0.01));
  for (const x of [-0.56, 0.56]) b.add(boite(0.06, 1.22, 0.06, fer, x, 0, -0.42, 0.008), boite(0.06, 0.05, 0.5, fer, x, 0, -0.42, 0.01), boite(0.05, 0.02, 0.11, C.or, x, 1.055, -0.36, 0.006), boite(0.05, 0.08, 0.02, C.or, x, 1.055, -0.305, 0.006));
  b.add(boite(1.12, 0.05, 0.05, fer, 0, 0.62, -0.44, 0.008));
  g.add(b);

  // poste 3 : la presse à cuisses, son siège incliné et ses rails
  const s = groupe(POSTES.presse.x, 0.02, 0);
  s.rotation.y = POSTES.presse.cap;
  const dossier = boite(0.4, 0.78, 0.09, cuir, 0, 0, 0, 0.035), assise = boite(0.4, 0.09, 0.36, cuir, 0, 0, 0, 0.035);
  dossier.rotation.x = -0.78; dossier.position.set(0, 0.6, -0.45);
  assise.rotation.x = -0.2; assise.position.set(0, 0.24, 0.04);
  s.add(dossier, assise, boite(0.1, 0.24, 0.5, fer, 0, 0, -0.1, 0.01), boite(0.95, 0.05, 0.08, fer, 0, 0, -0.62, 0.01), boite(0.95, 0.05, 0.08, fer, 0, 0, 1.12, 0.01));
  for (const x of [-0.42, 0.42]) s.add(barreau(0.025, V(x, 0.12, 0.02), V(x, 1.32, 1.22), metal()), boite(0.06, 0.05, 1.8, fer, x, 0, 0.25, 0.01), barreau(0.028, V(x, 0.02, 1.12), V(x, 1.22, 1.12), fer), barreau(0.024, V(x, 0.05, -0.6), V(x * 0.4, 0.55, -0.55), fer));
  s.add(barreau(0.026, V(-0.42, 1.3, 1.2), V(0.42, 1.3, 1.2), fer));
  for (const x of [-0.3, 0.3]) s.add(barreau(0.014, V(x, 0.05, 0.16), V(x, 0.36, 0.16), metal()), barreau(0.02, V(x, 0.3, 0.16), V(x, 0.42, 0.16), C.or));
  g.add(s);
  return g;
}

/** Un haltère couché le long de x, en pièces. */
const haltere = (r, c) => [couche(tube(0.014, 0.3, metal()), 0, 0, 0), ...[-1, 1].flatMap((s) => [couche(tube(r, 0.075, c, 0, 0, 0, r, 6), s * 0.105, 0, 0), couche(tube(r * 0.75, 0.012, C.or, 0, 0, 0, r * 0.75, 6), s * 0.148, 0, 0)])];

/* ---------- assemblage ---------- */

/** `lancer` est appelé quand on touche le mannequin ou la montre ; `pistes` : les mesures à tracer, comme sur la courbe. */
export const creerSalle = ({ immobile, lancer, pistes }) => async ({ son = {} } = {}) => {
  const scene = new THREE.Scene(), oeufs = [], camera = V(1, 1, 8);
  scene.add(figer(lieu()));
  await souffler();
  const fer = mat('#2a2d34', { roughness: 0.45, metalness: 0.5 }), homme = mannequin(), poste = groupe();
  scene.add(poste);
  poste.add(homme.g);

  /* ce que l'on soulève */
  const halteres = [0, 1].map(() => figer(groupe(0, 0, 0, ...haltere(0.072, C.noir))));
  const barre = groupe(0, 0, 0, couche(tube(0.014, 2.1, metal()), 0, 0, 0));
  for (const s of [-1, 1]) [[0.25, C.or], [0.25, C.noir], [0.16, C.blanc]].forEach(([r, c], i) => barre.add(disque(r, 0.045, laque(c), s * (0.72 + i * 0.05))));
  barre.children.slice(1).forEach((d, i) => { d.position.x = (i < 3 ? -1 : 1) * (0.72 + (i % 3) * 0.05); });
  const fonte = figer(barre), plaque = boite(0.72, 0.5, 0.05, fer, 0, -0.25, 0, 0.012), axes = groupe();
  for (const s of [-1, 1]) { axes.add(couche(tube(0.02, 0.36, metal()), s * 0.52, 0.06, 0.3)); for (let i = 0; i < 3; i++) { const d = disque(0.23, 0.045, laque([C.or, C.noir, C.rouge][i]), 0); d.position.set(s * (0.52 + i * 0.05), 0.06, 0.3); axes.add(d); } axes.add(boite(0.05, 0.06, 0.3, fer, s * 0.33, 0.03, 0.16, 0.01)); }
  const chariot = figer(groupe(0, 0, 0, plaque, axes, bloc(0.6, 0.01, 0.012, C.or, 0, 0.2, -0.027), bloc(0.6, 0.01, 0.012, C.or, 0, -0.21, -0.027)));
  chariot.quaternion.setFromUnitVectors(V(0, 0, 1), PENTE);
  scene.updateMatrixWorld();
  poste.add(...halteres, fonte, chariot);

  /* l'état : `exercice` en place, `serie` en cours, et ce que la page nous dit du compteur */
  const etat = { exercice: 'curl', vers: 'curl', attente: 0, signal: null, i: 0, reps: 0, voulu: 8, phase: 'pret', fin: 0 };
  const m = { sol: 0, theta: 0.1, part: 0, chaud: 0, tenir: 0 };

  /* les poses : tout est dit par trois nombres, le reste est de la géométrie */
  const HAUT = V(0, 1, 0), AVANT = V(0, 0, 1);
  const poses = {
    curl(t) {
      // `sol` : penché pour saisir ou reposer ; `theta` : l'angle de l'avant-bras
      const s = m.sol, souffle = Math.sin(t * 1.7) * 0.004, a = s * 1.05, bassin = V(0, lerp(0.915, 0.43, s) + souffle, lerp(0, -0.3, s)), haut = V(0, Math.cos(a - 0.03), Math.sin(a - 0.03)), face = V(0, -Math.sin(a - 0.03), Math.cos(a - 0.03));
      const mains = [1, -1].map((c) => {
        const coude = V(c * 0.225, bassin.y + 0.155, 0.0), haute = coude.add(V(c * 0.015, -0.31 * Math.cos(m.theta), 0.31 * Math.sin(m.theta)));
        const vide = V(c * 0.27, bassin.y - 0.14, 0.03);
        return haute.lerp(vide, 1 - m.tenir).lerp(V(c * 0.31, 0.095, 0.2), s);
      });
      homme.poser({ bassin, haut, face, mains, coudes: V(0.25, 0, -1), pieds: [V(0.13, 0.085, 0), V(-0.13, 0.085, 0)], genoux: V(0.25, 0, 1), semelle: HAUT, pointe: AVANT, regard: V(0, -Math.sin(a * 0.55), Math.cos(a * 0.55)), nuque: V(0, Math.cos(a * 0.55), Math.sin(a * 0.55)) });
      halteres.forEach((h, i) => { h.position.copy(mains[i]).lerp(V(i ? -0.31 : 0.31, 0.095, 0.2), 1 - m.tenir); h.rotation.set(0, 0, 0); });
    },
    developpe(t) {
      const haut = V(0, 0, -1), face = V(0, 1, 0), bassin = V(0, 0.565, 0.24), p = m.part, r = 1 - m.tenir;
      const y = lerp(1.1, 0.735, p) + Math.sin(t * 1.7) * 0.002 * r, z = lerp(-0.2, -0.1, p) - r * 0.13;
      homme.poser({ bassin, haut, face, mains: [V(0.36, y, z), V(-0.36, y, z)], coudes: V(1, -0.75, 0.55), pieds: [V(0.27, 0.085, 0.6), V(-0.27, 0.085, 0.6)], genoux: V(0.35, 1, 0.5), semelle: HAUT, pointe: V(0.12, 0, 1).setX(0), nuque: haut, regard: face });
      fonte.position.set(0, y, z);
    },
    presse(t) {
      const a = 0.78, haut = V(0, Math.cos(a), -Math.sin(a)), face = V(0, Math.sin(a), Math.cos(a)), bassin = V(0, 0.42, -0.04);
      const pied = bassin.clone().addScaledVector(PENTE, lerp(0.83, 0.5, m.part)), pointe = V(0, Math.SQRT1_2, -Math.SQRT1_2);
      homme.poser({ bassin, haut, face, mains: [V(0.3, 0.41, 0.16), V(-0.3, 0.41, 0.16)], coudes: V(0.7, -0.2, -1), pieds: [V(0.13, pied.y, pied.z), V(-0.13, pied.y, pied.z)], genoux: V(0.3, 1, -0.6), semelle: PENTE.clone().negate(), pointe, regard: V(0, 0.35, 0.94), nuque: V(0, 0.94, -0.35) });
      chariot.position.copy(pied).addScaledVector(PENTE, 0.095).addScaledVector(pointe, 0.05);
    },
  };

  /* la montre géante : ce que l'on verrait à son poignet */
  let bond = 0;
  const grande = montre((c, L, H, dt, t) => {
    const e = L / 256, { phase } = etat, p = POSTES[etat.exercice], cx = L / 2;
    c.fillStyle = '#000'; c.fillRect(0, 0, L, H);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const reste = Math.max(0, 90 - etat.fin), part = phase === 'repos' ? reste / 90 : phase === 'serie' ? etat.reps / etat.voulu : 0;
    // le liseré qui fait le tour de l'écran
    const tour = 2 * (L + H) - 8 * 14 * e - (8 - 2 * PI) * 44 * e;
    c.lineWidth = 9 * e; c.lineCap = 'round';
    c.setLineDash([]); c.strokeStyle = '#2b2721'; c.beginPath(); c.roundRect(9 * e, 9 * e, L - 18 * e, H - 18 * e, 44 * e); c.stroke();
    if (part > 0) { c.setLineDash([tour * Math.min(1, part), tour * 2]); c.strokeStyle = C.or; c.beginPath(); c.roundRect(9 * e, 9 * e, L - 18 * e, H - 18 * e, 44 * e); c.stroke(); c.setLineDash([]); }
    c.fillStyle = '#fff'; c.font = police(23 * e, 700); c.fillText(p.nom, cx, 50 * e, L - 60 * e);
    if (phase === 'repos') {
      c.fillStyle = C.or; c.font = police(24 * e, 600); c.fillText('Repos', cx, 104 * e);
      c.font = police(82 * e, 700); c.fillText(`${Math.floor(reste / 60)}:${String(Math.floor(reste % 60)).padStart(2, '0')}`, cx, 168 * e);
      c.fillStyle = '#fff'; c.font = police(25 * e, 600); c.fillText(etat.reps ? `${etat.reps} répétitions` : 'Série validée', cx, 236 * e);
      c.fillStyle = '#9a9aa0'; c.font = police(20 * e, 500); c.fillText('Série 2 sur 4', cx, 270 * e);
      return;
    }
    c.fillStyle = C.or; c.font = police(20 * e, 600); c.fillText('Série 1 sur 4', cx, 80 * e);
    c.font = police((108 + bond * 22) * e, 800); c.fillText(phase === 'serie' && etat.reps ? etat.reps : phase === 'serie' ? '0' : '–', cx, 160 * e);
    c.fillStyle = '#9a9aa0'; c.font = police(21 * e, 600); c.fillText(phase === 'serie' ? (etat.exercice === 'presse' ? 'rien ne bouge' : etat.reps ? 'répétitions' : 'j’écoute') : p.charge, cx, 222 * e);
    // les petites barres de l'enregistrement
    for (let i = 0; i < 11; i++) { const h = (phase === 'serie' ? 6 + 26 * Math.abs(Math.sin(t * 6 + i * 1.7) * Math.sin(t * 2.3 + i)) : 5) * e; c.fillStyle = phase === 'serie' ? C.or : '#4a453b'; c.beginPath(); c.roundRect(cx + (i - 5) * 13 * e - 3.5 * e, 264 * e - h / 2, 7 * e, h, 3.5 * e); c.fill(); }
  }, 512);
  const cadran = grande.g, ici = V(1.42, 0.02, 0.3);
  cadran.rotation.y = -0.16;
  cadran.scale.setScalar(1.35);
  poste.parent.add(cadran);

  /* le signal : trois rubans de lumière, du poignet à la montre. Le plus récent est au poignet. */
  const N = 150, DUREE = 3.2, rubans = ['#f2c261', '#ffffff', '#6fb7ff'].map((couleur, i) => {
    const geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(N * 6), 3), idx = [];
    for (let k = 0; k < N - 1; k++) idx.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 1, 2 * k + 3, 2 * k + 2);
    geo.setAttribute('position', pos.setUsage(THREE.DynamicDrawUsage));
    geo.setIndex(idx);
    const r = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
    r.frustumCulled = false;
    scene.add(r);
    return { r, pos, i };
  });
  const poignet = V(), arrivee = V(), point = V();
  let eclat = 0;
  function tracer(dt) {
    eclat = immobile ? 0 : damp(eclat, etat.phase === 'serie' ? 1 : 0, 5, dt);
    const visible = eclat > 0.01;
    // la montre est au poignet gauche
    homme.g.children.find((o) => o.userData.montre).localToWorld(poignet.set(0, 0.21, -0.03));
    cadran.updateMatrixWorld();
    cadran.localToWorld(arrivee.set(-0.2, 0.86, 0.02));
    for (const { r, pos, i } of rubans) {
      r.visible = visible;
      if (!visible) continue;
      r.material.opacity = eclat * [0.95, 0.75, 0.8][i];
      const [canal, gain] = pistes[etat.exercice][i];
      for (let k = 0; k < N; k++) {
        const u = k / (N - 1), env = Math.sin(PI * u) ** 0.6, q = etat.signal?.[Math.floor(etat.i - u * DUREE * HZ)];
        point.lerpVectors(poignet, arrivee, u);
        const y = point.y + env * (0.16 - i * 0.13 + (q ? q[canal] * gain * 0.055 : 0)), z = point.z + env * 0.16, e = 0.0055 + 0.002 * env;
        pos.setXYZ(2 * k, point.x, y - e, z); pos.setXYZ(2 * k + 1, point.x, y + e, z);
      }
      pos.needsUpdate = true;
    }
  }

  /* Milo regarde l'effort */
  const milo = creerMilo(), w = V(), pose = { pose: 'assis', sec: immobile };
  scene.add(milo.objet);
  let regard = 0, lever = 0, socle;

  /** Le mannequin, la montre et Milo passent d'un poste à l'autre, hors champ. */
  function installer(nom) {
    const p = POSTES[(etat.exercice = nom)];
    poste.position.set(p.x, 0.02, 0);
    poste.rotation.y = p.cap;
    cadran.position.copy(ici).setX(p.x + (p.montre ?? 1.42));
    halteres.forEach((h) => { h.visible = nom === 'curl'; });
    fonte.visible = nom === 'developpe';
    chariot.visible = true;
    Object.assign(m, { sol: 0, theta: 0.1, part: nom === 'presse' ? 0.12 : 0, tenir: nom === 'presse' ? 1 : 0, chaud: 0 });
    for (const x of Object.keys(homme.muscles)) homme.chauffer(x, 0);
    milo.objet.position.set(p.x + p.milo[0], p.milo[1] + 0.02, p.milo[2]);
    milo.objet.rotation.y = p.milo[3];
    ombres.forEach((o) => { o.position.x = p.x + (o.userData.x && (p.montre ?? 1.42)); });
  }
  const ombres = [ombre(1.0, 0.9, 0, 0, 0.026, 0.4), ombre(0.75, 0.6, 1.42, 0.3, 0.026, 0.45)];
  ombres.forEach((o, i) => { o.userData.x = i ? 1.42 : 0; });
  scene.add(...ombres);
  // la presse reste chargée, même quand personne n'est dessus
  const garee = chariot.clone(), libre = figer(barre);
  { const p = POSTES.presse, h = groupe(p.x, 0.02, 0); h.rotation.y = p.cap; garee.position.copy(V(0, 0.42, -0.04)).addScaledVector(PENTE, 0.83).addScaledVector(V(0, Math.SQRT1_2, -Math.SQRT1_2), 0.05); h.add(garee); scene.add(h); socle = h; }
  const support = groupe(POSTES.developpe.x, 0.02, 0, libre);
  support.rotation.y = POSTES.developpe.cap;
  libre.position.set(0, 1.1, -0.33);
  scene.add(support);
  installer('curl');

  function bouger(t, dt) {
    if (etat.vers !== etat.exercice && (etat.attente -= dt) <= 0) installer(etat.vers);
    const { exercice, phase, signal } = etat, k = (v, but, vif) => (immobile ? but : damp(v, but, vif, dt));
    chariot.visible = exercice === 'presse';
    socle.visible = !chariot.visible;
    support.visible = !fonte.visible;
    let theta = 0.1, part = exercice === 'presse' ? 0.12 : 0, sol = 0, tenir = exercice === 'presse' ? 1 : 0, vif = 6;
    if (phase === 'approche') { sol = exercice === 'curl' ? 1 : 0; tenir = exercice === 'curl' ? 0 : 1; }
    if (phase === 'serie' && signal) {
      const q = signal[Math.min(signal.length - 1, Math.floor(etat.i))];
      sol = exercice === 'curl' ? clamp((0.1 - q[9]) / 1.4, 0, 1) : 0;
      theta = Math.max(0.1, q[9]);
      part = exercice === 'presse' ? 0.12 + 0.88 * q[10] : q[10];
      tenir = 1;
      vif = 30;
    }
    m.sol = k(m.sol, sol, vif); m.theta = k(m.theta, theta, vif); m.part = k(m.part, part, vif);
    m.tenir = k(m.tenir, tenir, exercice === 'curl' ? (phase === 'serie' ? 30 : 7) : 5);
    poses[exercice](immobile ? 0 : t);
    // plus la série avance, plus ça chauffe ; et chaque geste le fait sentir
    const effort = phase === 'serie' ? 0.3 + 0.5 * Math.min(1, etat.i / (signal?.length || 1) * 1.3) + 0.35 * (exercice === 'curl' ? clamp((m.theta - 0.1) / 2.1, 0, 1) : m.part) : phase === 'repos' ? 0.45 * Math.exp(-etat.fin / 14) + 0.12 : 0;
    m.chaud = k(m.chaud, effort, 6);
    for (const [nom, part2] of Object.entries(POSTES[exercice].muscles)) homme.chauffer(nom, m.chaud * part2);
    if (phase === 'repos') etat.fin += dt;
    // la grande montre vibre quand elle compte
    bond = Math.max(0, bond - dt * 4);
    cadran.rotation.z = Math.sin(bond * 40) * bond * 0.012;
    grande.ecran.userData.anime(t, dt, performance.now() / 1000);
    tracer(dt);
    // Milo suit la charge des yeux
    milo.tete.getWorldPosition(w).negate().add(phase === 'serie' && exercice !== 'presse' ? poignet : camera);
    const cap = milo.objet.rotation.y, vise = clamp(Math.atan2(Math.sin(Math.atan2(w.x, w.z) - cap), Math.cos(Math.atan2(w.x, w.z) - cap)), -1.1, 1.1);
    regard = k(regard, vise, 5);
    lever = k(lever, clamp(-Math.atan2(w.y, Math.hypot(w.x, w.z)), -0.6, 0.35), 5);
    milo.animer(t, dt, Object.assign(pose, { lacet: regard, tangage: lever }));
  }

  for (const { x } of Object.values(POSTES)) { const z = new THREE.Mesh(new THREE.BoxGeometry(3, 1.9, 1.8)); z.position.set(x + 0.4, 0.95, 0); z.updateMatrixWorld(); z.userData = { nom: 'serie', agir: () => { son.clic?.(); lancer(); } }; oeufs.push(z); }

  /* lumière : une salle le soir, toujours la même */
  const cle = new THREE.DirectionalLight('#ffe3bd', 2.5), ciel = new THREE.HemisphereLight('#dfe8ff', '#6b5236', 1.15);
  cle.castShadow = true;
  cle.shadow.mapSize.set(2048, 2048);
  Object.assign(cle.shadow.camera, { left: -2.8, right: 2.8, top: 2.6, bottom: -2.2, near: 1, far: 14 });
  cle.shadow.normalBias = 0.02;
  cle.shadow.radius = 4;
  const contre = new THREE.PointLight('#ffb54a', 5, 5, 1.4), froid = new THREE.PointLight('#7fb2ff', 5, 6, 1.4);
  scene.add(cle, cle.target, ciel, contre, froid);
  scene.environmentIntensity = 0.45;

  return {
    scene, oeufs, etat,
    nuit() {},
    /** Prépare le poste, puis fait la mise en place ; la durée à attendre avant de lancer le signal, en secondes. */
    approcher(exercice, voulu) {
      const change = etat.vers !== exercice;
      Object.assign(etat, { vers: exercice, attente: 0.55, voulu, phase: 'approche', reps: 0, signal: null, i: 0, fin: 0 });
      return immobile ? 0 : (change ? 1.7 : 0) + (exercice === 'curl' ? 0.75 : 0.5);
    },
    /** Va au poste, sans rien commencer. */
    choisir(exercice) { Object.assign(etat, { vers: exercice, attente: 0.55, phase: 'pret', reps: 0, signal: null }); },
    suivre(signal, i, reps) { if (reps > etat.reps) bond = 1; Object.assign(etat, { phase: 'serie', signal, i, reps }); },
    finir(reps) { Object.assign(etat, { phase: 'repos', reps, fin: 0 }); },
    animer(t, dt, reel, pos) {
      if (pos) camera.copy(pos);
      // la lumière suit le poste qu'on regarde
      const x = POSTES[etat.exercice].x;
      cle.position.set(x + 2.6, 5, 4.6); cle.target.position.set(x + 0.3, 0.6, 0); contre.position.set(x - 1.3, 1.9, -1.2); froid.position.set(x + 2.2, 1.7, -1.1);
      bouger(t, dt);
    },
  };
};
