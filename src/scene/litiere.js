// La litière connectée de Milo, d'après la vraie : une coque blanche, un tambour gris qui tourne, un écran, un tiroir.
// De temps en temps, ou quand on la touche, elle se nettoie.
import * as THREE from 'three';
import { PI, boite, boule, ecran, extruder, figer, groupe, mat, mt, piece, tourner } from './outils.js';

const VERT = '#c8ec4a';
const galet = (w, h, r, x = 0, y = 0, S = THREE.Shape) => {
  const s = new S(), a = w / 2 - r, b = h / 2 - r;
  s.absarc(x + a, y + b, r, 0, PI / 2).absarc(x - a, y + b, r, PI / 2, PI).absarc(x - a, y - b, r, PI, 1.5 * PI).absarc(x + a, y - b, r, 1.5 * PI, 2 * PI);
  s.closePath();
  return s;
};
const doux = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

export function litiere() {
  const X = -0.115, Y = 0.055, blanc = mat('#f6f5f1', { roughness: 0.32 }), gris = mat('#8b949b', { roughness: 0.42 }), nuit = mat('#2b3036', { roughness: 0.8 }), joint = mat('#c9cbca');
  const g = groupe(-3.02, 0, 2.1), corps = groupe(0, 0.36, 0), fixe = groupe();
  g.rotation.y = 0.9;
  // la coque, percée d'une niche ronde où tourne le tambour
  const forme = galet(0.74, 0.62, 0.19);
  forme.holes.push(galet(0.48, 0.48, 0.235, X, Y, THREE.Path));
  const fond = piece(new THREE.CircleGeometry(0.25, 32), nuit, X, Y, -0.17);
  fixe.add(extruder(forme, 0.46, blanc, 0.03, 8), fond, boite(0.5, 0.05, 0.4, joint, 0, -0.36, 0, 0.02));
  fixe.add(tourner(piece(new THREE.CylinderGeometry(0.214, 0.214, 0.4, 48, 1, true), mat('#3a4047', { side: THREE.DoubleSide, roughness: 0.8 }), X, Y, 0), PI / 2));
  // la litière elle-même reste au fond, quoi que fasse le tambour
  const tas = new THREE.Shape(); tas.absarc(X, Y, 0.16, 1.22 * PI, 1.78 * PI);
  const sable = extruder(tas, 0.3, mt('beton', '#d8c9a8')); sable.position.z = -0.02;
  fixe.add(sable);
  // joints du capot et du tiroir, boutons, voyant
  fixe.add(boite(0.2, 0.003, 0.003, joint, 0.262, 0.055, 0.27, 0.001));
  for (const [x, r] of [[0.205, 0.008], [0.34, 0.008]]) fixe.add(tourner(piece(new THREE.CylinderGeometry(r, r, 0.004, 16), joint, x, 0.005, 0.271), PI / 2));
  const visage = extruder(galet(0.075, 0.02, 0.0099), 0.004, nuit); visage.position.set(X, -0.225, 0.2705);
  fixe.add(visage);
  corps.add(figer(fixe));
  const led = new THREE.Mesh(new THREE.ShapeGeometry(galet(0.055, 0.008, 0.0039)), new THREE.MeshBasicMaterial({ color: VERT, transparent: true, toneMapped: false }));
  led.position.set(X, -0.225, 0.2735);

  /* le tambour */
  const tambour = groupe(), anneau = galet(0.345, 0.335, 0.145);
  anneau.holes.push(galet(0.265, 0.28, 0.092, 0, 0, THREE.Path));
  const face = extruder(anneau, 0.06, gris, 0.022, 5), levre = galet(0.25, 0.265, 0.085);
  levre.holes.push(galet(0.228, 0.243, 0.074, 0, 0, THREE.Path));
  const bord = extruder(levre, 0.012, '#c3c9cd', 0.004, 2);
  face.position.z = 0.14; bord.position.z = 0.196;
  tambour.add(face, bord, tourner(piece(new THREE.CylinderGeometry(0.168, 0.168, 0.32, 40, 1, true), mat('#4a5158', { side: THREE.DoubleSide, roughness: 0.8 }), 0, 0, -0.02), PI / 2));
  for (let i = 0; i < 10; i++) { const a = (i * 2 * PI) / 10; tambour.add(tourner(boite(0.012, 0.02, 0.3, '#69727a', cos(a) * 0.16, sin(a) * 0.16 - 0.01, -0.03, 0.004), 0, 0, 0)); }
  const roue = figer(tambour);
  roue.position.set(X, Y, 0);

  /* le tiroir, avec son sac noir déjà fermé */
  const t = groupe(), devant = extruder(galet(0.135, 0.225, 0.035), 0.012, blanc, 0.004, 3), poignee = extruder(galet(0.032, 0.12, 0.0159), 0.004, gris, 0.002, 2);
  poignee.position.set(-0.028, 0.02, 0.0095);
  t.add(devant, poignee, boite(0.11, 0.1, 0.16, joint, 0, -0.1, -0.09, 0.01), boule(0.052, mat('#25282d', { roughness: 0.35 }), 0, 0.062, -0.075, 0.9, 1, 1), boule(0.014, mat('#25282d', { roughness: 0.35 }), 0, 0.119, -0.075, 1, 1.3, 1));
  const tiroir = figer(t);
  tiroir.position.set(0.262, -0.145, 0.264);

  let u = -1, attente = 25; // u : où en est le cycle, en secondes ; négatif, elle attend
  const DUREE = 9, affichage = ecran(0.066, 0.066, 96, 10, (c, L) => {
    c.fillStyle = '#0d0f12'; c.fillRect(0, 0, L, L);
    c.strokeStyle = c.fillStyle = VERT; c.lineWidth = 8; c.lineCap = c.lineJoin = 'round'; c.beginPath();
    if (u < 0) { c.moveTo(30, 50); c.lineTo(43, 63); c.lineTo(67, 35); } else c.arc(L / 2, L / 2, 26, u * 5, u * 5 + 1 + 4.6 * (u / DUREE));
    c.stroke();
  }, { toneMapped: false });
  affichage.userData.anime(0, 0, 0);
  affichage.position.set(0.272, 0.005, 0.2725);
  corps.add(roue, tiroir, affichage, led);
  g.add(corps, boite(0.52, 0.016, 0.26, mt('gomme', '#7d848b'), X, 0, 0.46, 0.006));

  return {
    g,
    /** Lance un nettoyage, sauf s'il y en a déjà un. */
    nettoyer() { if (u < 0) u = 0; },
    animer(t, dt, reel) {
      if (u < 0) { if ((attente -= dt) < 0) u = 0; } else if ((u += dt) > DUREE) { u = -1; attente = 45 + Math.random() * 45; }
      const v = Math.max(0, u);
      roue.rotation.z = -2.5 * PI * (doux(0.6, 3.6, v) - doux(4.1, 7.1, v)); // un tour et quart pour tamiser, puis retour
      tiroir.position.z = 0.264 + 0.12 * (doux(7.2, 7.7, v) - doux(8.3, 8.9, v));
      corps.position.x = v > 0.6 && v < 7.1 ? Math.sin(t * 70) * 0.0012 : 0;
      led.material.opacity = u < 0 ? 0.75 : 0.55 + 0.45 * Math.sin(u * 7);
      affichage.userData.anime(t, dt, reel);
    },
  };
}
const { cos, sin } = Math;
