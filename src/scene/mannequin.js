// Un mannequin d'atelier dont les muscles s'allument, comme sur l'écran de récupération de Muscouns.
// On lui donne un bassin, un buste, des mains et des pieds ; les coudes et les genoux se calculent.
import * as THREE from 'three';
import { C, mat, boite, tube, tour, groupe, figer, piece, metal } from './outils.js';

const BRAS = [0.29, 0.31], JAMBE = [0.43, 0.42], CLAIR = new THREE.Color('#d9d1c3'), OR = new THREE.Color('#ea8c00');
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Où plier : le coude ou le genou, entre `a` et `c`, du côté de `pole`. */
export function articulation(a, c, [l1, l2], pole) {
  const u = c.clone().sub(a), d = Math.min(u.length(), l1 + l2 - 1e-4);
  u.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const cote = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
  return a.clone().addScaledVector(u, x).addScaledVector(cote, h);
}

export function mannequin() {
  const g = groupe(), peau = mat('#e9e2d5', { roughness: 0.5 }), noir = mat('#1f2126', { roughness: 0.75 }), joint = mat('#8f8a80', { roughness: 0.6 });
  const muscles = {}, muscle = (nom) => (muscles[nom] ??= new THREE.MeshStandardMaterial({ color: CLAIR, emissive: '#ff8a00', emissiveIntensity: 0, roughness: 0.42 }));
  const oeuf = (c, x, y, z, rx, ry, rz, ax = 0, az = 0) => { const m = piece(new THREE.SphereGeometry(1, 28, 20), c, x, y, z, ax, 0, az); m.scale.set(rx, ry, rz); return m; };
  const os = (...pieces) => { const o = figer(groupe(0, 0, 0, ...pieces)); g.add(o); return o; };
  const deux = (f) => [1, -1].flatMap(f);

  // buste : l'origine est au bassin, y monte vers la nuque, z regarde devant
  const buste = os(
    oeuf(peau, 0, 0.17, 0, 0.128, 0.17, 0.09), oeuf(peau, 0, 0.35, -0.005, 0.168, 0.16, 0.108), oeuf(noir, 0, 0.0, 0, 0.158, 0.105, 0.115), piece(new THREE.TorusGeometry(0.128, 0.014, 10, 40), C.or, 0, 0.075, 0, Math.PI / 2),
    tube(0.05, 0.12, peau, 0, 0.47, -0.012, 0.046), oeuf(muscle('dos'), 0, 0.468, -0.022, 0.135, 0.058, 0.055),
    ...deux((s) => [oeuf(muscle('pecs'), s * 0.074, 0.385, 0.078, 0.086, 0.066, 0.04, 0, s * 0.18), oeuf(muscle('dos'), s * 0.1, 0.3, -0.05, 0.075, 0.15, 0.06, 0, -s * 0.15), oeuf(muscle('epaules'), s * 0.178, 0.437, 0, 0.062, 0.082, 0.07, 0, s * 0.5)]),
    ...[0.13, 0.19, 0.25].flatMap((y) => deux((s) => [oeuf(muscle('abdos'), s * 0.034, y, 0.082 + (y - 0.13) * 0.12, 0.032, 0.028, 0.016)])),
  );
  const tete = os(oeuf(peau, 0, 0.1, 0.005, 0.078, 0.108, 0.092), oeuf(peau, 0, 0.05, 0.035, 0.05, 0.052, 0.05), ...deux((s) => [oeuf(peau, s * 0.079, 0.09, 0, 0.012, 0.028, 0.018)]), oeuf(noir, 0, 0.128, -0.014, 0.0815, 0.09, 0.09),
    ...deux((s) => [oeuf(noir, s * 0.031, 0.098, 0.089, 0.0085, 0.0135, 0.006), oeuf(noir, s * 0.032, 0.127, 0.083, 0.017, 0.0042, 0.006, 0, -s * 0.12)]), oeuf(peau, 0, 0.076, 0.096, 0.011, 0.016, 0.012), oeuf(joint, 0, 0.043, 0.0815, 0.02, 0.0036, 0.005));

  const cotes = [1, -1].map((s) => {
    const bras = os(oeuf(joint, 0, 0, 0, 0.044, 0.044, 0.044), tube(0.043, 0.29, peau, 0, 0, 0, 0.034), oeuf(joint, 0, 0.29, 0, 0.036, 0.036, 0.036), oeuf(muscle('triceps'), 0, 0.12, -0.022, 0.037, 0.105, 0.032));
    const biceps = oeuf(muscle('biceps'), 0, 0.15, 0.02, 0.036, 0.095, 0.034);
    bras.add(biceps);
    const avant = os(tube(0.034, 0.25, peau, 0, 0, 0, 0.024), oeuf(muscle('avant-bras'), 0, 0.075, 0.004, 0.039, 0.085, 0.037), oeuf(peau, 0, 0.3, 0, 0.034, 0.045, 0.043), oeuf(joint, 0, 0.25, 0, 0.026, 0.024, 0.026));
    if (s > 0) avant.add(figer(groupe(0, 0, 0, tube(0.0285, 0.03, C.or, 0, 0.2, 0, 0.0275), boite(0.04, 0.048, 0.017, mat('#15161a', { roughness: 0.25, metalness: 0.7 }), 0, 0.19, -0.034, 0.008), boite(0.032, 0.04, 0.004, mat('#ffcf6b', { emissive: '#ffb52e', emissiveIntensity: 1.4 }), 0, 0.194, -0.0435, 0.003)))), avant.userData.montre = true; // la montre
    const cuisse = os(oeuf(noir, 0, 0.02, 0, 0.08, 0.075, 0.082), tube(0.082, 0.17, noir, 0, 0, 0, 0.076), tube(0.068, 0.27, peau, 0, 0.16, 0, 0.046), oeuf(joint, 0, 0.43, 0, 0.048, 0.05, 0.05), ...deux((d) => [oeuf(muscle('quadriceps'), d * 0.028, 0.27, 0.026, 0.036, 0.125, 0.04)]), oeuf(muscle('fessiers'), 0, 0.27, -0.03, 0.045, 0.12, 0.035));
    const tibia = os(tube(0.045, 0.4, peau, 0, 0, 0, 0.032), oeuf(muscle('mollets'), 0, 0.12, -0.022, 0.044, 0.11, 0.042), oeuf(joint, 0, 0.42, 0, 0.034, 0.034, 0.034));
    const pied = os(boite(0.088, 0.05, 0.25, noir, 0, -0.045, 0.055, 0.024), boite(0.0885, 0.014, 0.251, C.or, 0, -0.053, 0.055, 0.007), oeuf(noir, 0, 0.005, 0.0, 0.043, 0.04, 0.05));
    return { s, bras, biceps, avant, cuisse, tibia, pied };
  });

  const X = V(), Y = V(), Z = V(), M = new THREE.Matrix4();
  /** Pose un os : son origine, la direction de sa longueur, et le côté qu'il présente devant. */
  const poserOs = (o, p, y, z) => { Y.copy(y).normalize(); X.crossVectors(Y, z).normalize(); Z.crossVectors(X, Y); o.position.copy(p); o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); };

  return {
    g, muscles, tete,
    /** `mains` et `pieds` : gauche (+x) puis droite. `haut` : du bassin vers la nuque ; `face` : devant le buste. */
    poser({ bassin, haut, face, mains, coudes, pieds, genoux, semelle, pointe, regard = face, nuque = haut }) {
      const droite = V().crossVectors(haut, face).normalize(), dans = (x, y, z) => bassin.clone().addScaledVector(droite, x).addScaledVector(haut, y).addScaledVector(face, z);
      poserOs(buste, bassin, haut, face);
      poserOs(tete, dans(0, 0.542, 0), nuque, regard);
      cotes.forEach(({ s, bras, biceps, avant, cuisse, tibia, pied }, i) => {
        const e = dans(s * 0.195, 0.445, 0), m = mains[i], pole = coudes.clone().setX(coudes.x * s), k = articulation(e, m, BRAS, pole), devant = pole.clone().negate();
        poserOs(bras, e, k.clone().sub(e), devant);
        poserOs(avant, k, m.clone().sub(k), devant);
        // le biceps gonfle quand le coude se ferme
        const plie = 1 - Math.min(1, (e.distanceTo(m) - 0.2) / 0.4);
        biceps.scale.set(0.036 + plie * 0.008, 0.095 - plie * 0.012, 0.034 + plie * 0.016);
        const h = dans(s * 0.088, -0.03, 0), a = pieds[i], j = articulation(h, a, JAMBE, genoux.clone().setX(genoux.x * s));
        poserOs(cuisse, h, j.clone().sub(h), genoux);
        poserOs(tibia, j, a.clone().sub(j), genoux);
        poserOs(pied, a, semelle, pointe);
      });
      return cotes;
    },
    /** Allume un groupe de muscles, de 0 à 1. */
    chauffer(nom, k) { const m = muscles[nom]; m.color.copy(CLAIR).lerp(OR, Math.min(1, k * 1.5)); m.emissiveIntensity = k * k * 0.75; },
  };
}
