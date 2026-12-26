// Milo. Corps sculpté par distances (des volumes qui fondent les uns dans les autres), maillé au chargement,
// puis attaché à un squelette : il marche, s'assoit, s'allonge et dort.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// nom : [parent, position debout]
const OS = {
  bassin: [null, 0, 0.3, -0.16], dos: ['bassin', 0, 0.305, -0.02], poitrail: ['dos', 0, 0.305, 0.12], cou: ['poitrail', 0, 0.36, 0.2], tete: ['cou', 0, 0.45, 0.27],
  avG1: ['poitrail', 0.07, 0.25, 0.15], avG2: ['avG1', 0.07, 0.14, 0.14], avG3: ['avG2', 0.07, 0.035, 0.15],
  avD1: ['poitrail', -0.07, 0.25, 0.15], avD2: ['avD1', -0.07, 0.14, 0.14], avD3: ['avD2', -0.07, 0.035, 0.15],
  arG1: ['bassin', 0.075, 0.27, -0.17], arG2: ['arG1', 0.082, 0.16, -0.12], arG3: ['arG2', 0.08, 0.075, -0.21], arG4: ['arG3', 0.08, 0.025, -0.19],
  arD1: ['bassin', -0.075, 0.27, -0.17], arD2: ['arD1', -0.082, 0.16, -0.12], arD3: ['arD2', -0.08, 0.075, -0.21], arD4: ['arD3', -0.08, 0.025, -0.19],
  q1: ['bassin', 0, 0.35, -0.27], q2: ['q1', 0, 0.37, -0.35], q3: ['q2', 0, 0.385, -0.43], q4: ['q3', 0, 0.395, -0.51], q5: ['q4', 0, 0.4, -0.59],
};
const noms = Object.keys(OS);
const pos = (n) => V(...OS[n].slice(1));
// volumes : [os, a, b, rayon a, rayon b, aplati en x]
const VOLUMES = [
  ['bassin', V(0, 0.297, -0.18), V(0, 0.288, -0.08), 0.124, 0.137, 1], ['dos', V(0, 0.288, -0.08), V(0, 0.283, 0.03), 0.137, 0.134, 1], ['poitrail', V(0, 0.285, 0.03), V(0, 0.302, 0.15), 0.134, 0.11, 0.97],
  ['cou', V(0, 0.325, 0.16), V(0, 0.42, 0.245), 0.09, 0.074, 1], ['tete', V(0, 0.47, 0.258), V(0, 0.461, 0.284), 0.087, 0.083, 1.14],
  ['tete', V(0.021, 0.428, 0.349), V(-0.021, 0.428, 0.349), 0.029, 0.029, 1], ['tete', V(0, 0.407, 0.338), V(0, 0.402, 0.315), 0.023, 0.03, 1], ['tete', V(0, 0.488, 0.322), V(0, 0.451, 0.366), 0.022, 0.0135, 1],
  ['tete', V(0.054, 0.434, 0.282), V(-0.054, 0.434, 0.282), 0.05, 0.05, 1],
];
for (const [c, s] of [['G', 1], ['D', -1]]) VOLUMES.push(
  [`av${c}1`, V(s * 0.062, 0.27, 0.13), V(s * 0.068, 0.15, 0.142), 0.066, 0.042, 1], [`av${c}2`, V(s * 0.068, 0.15, 0.142), V(s * 0.068, 0.045, 0.148), 0.041, 0.033, 1], [`av${c}3`, V(s * 0.068, 0.034, 0.152), V(s * 0.068, 0.03, 0.188), 0.035, 0.034, 1.06],
  [`ar${c}1`, V(s * 0.062, 0.27, -0.17), V(s * 0.078, 0.18, -0.13), 0.1, 0.068, 0.85], [`ar${c}2`, V(s * 0.08, 0.16, -0.13), V(s * 0.08, 0.085, -0.2), 0.05, 0.032, 1], [`ar${c}3`, V(s * 0.08, 0.08, -0.205), V(s * 0.08, 0.035, -0.19), 0.029, 0.027, 1], [`ar${c}4`, V(s * 0.08, 0.032, -0.19), V(s * 0.08, 0.03, -0.14), 0.033, 0.033, 1.04],
);
const q = ['q1', 'q2', 'q3', 'q4', 'q5'].map(pos);
q.forEach((p, i) => VOLUMES.push([`q${i + 1}`, i ? p : V(0, 0.33, -0.23), q[i + 1] ?? V(0, 0.4, -0.655), 0.041 - i * 0.002, 0.039 - i * 0.002, 1]));

const plats = VOLUMES.map(([os, a, b, ra, rb, e]) => ({ os: noms.indexOf(os), ax: a.x, ay: a.y, az: a.z, dx: b.x - a.x, dy: b.y - a.y, dz: b.z - a.z, l2: a.distanceToSquared(b) || 1e-9, ra, dr: rb - ra, e, mou: /^(q|a.[GD][34])/.test(os) ? 0.018 : os === 'tete' ? 0.024 : 0.045 }));
function distance(v, x, y, z) {
  const px = x / v.e - v.ax, py = y - v.ay, pz = z - v.az;
  const t = Math.min(1, Math.max(0, (px * v.dx + py * v.dy + pz * v.dz) / v.l2));
  const X = px - v.dx * t, Y = py - v.dy * t, Z = pz - v.dz * t;
  return Math.sqrt(X * X + Y * Y + Z * Z) - v.ra - v.dr * t; // appelée des millions de fois : hypot est bien plus lent
}
function champ(x, y, z, volumes = plats) {
  let d = 1;
  for (const v of volumes) {
    const e = distance(v, x, y, z), k = v.mou, h = Math.max(k - Math.abs(d - e), 0) / k;
    d = Math.min(d, e) - (h * h * k) / 4;
  }
  return d;
}

/** Surface nets : un sommet par case traversée par la surface, au barycentre des arêtes coupées. */
function mailler(pas) {
  const min = [-0.2, -0.02, -0.72], n = [0.4, 0.64, 1.18].map((l) => Math.ceil(l / pas) + 1);
  const [nx, ny, nz] = n, id = (i, j, k) => i + nx * (j + ny * k), g = new Float32Array(nx * ny * nz);
  // On sonde par blocs : loin de la surface, inutile de calculer chaque point.
  // Et près d'elle, seuls les volumes du voisinage comptent : les autres ne changent rien au résultat.
  const B = 5, proches = new Map(), bloc = (a, b, c) => ((a / B) | 0) + 100 * (((b / B) | 0) + 100 * ((c / B) | 0)), portee = 2 * B * pas * Math.sqrt(3) + Math.max(...plats.map((v) => v.mou));
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const m = (B - 1) / 2, x = min[0] + (i + m) * pas, y = min[1] + (j + m) * pas, z = min[2] + (k + m) * pas, d = champ(x, y, z), loin = Math.abs(d) > pas * B * 1.15;
    const e = plats.map((v) => distance(v, x, y, z)), pres = plats.filter((_, q) => e[q] < Math.min(...e) + portee);
    proches.set(bloc(i, j, k), pres);
    for (let c = k; c < Math.min(k + B, nz); c++) for (let b = j; b < Math.min(j + B, ny); b++) for (let a = i; a < Math.min(i + B, nx); a++) g[id(a, b, c)] = loin ? d : champ(min[0] + a * pas, min[1] + b * pas, min[2] + c * pas, pres);
  }
  const som = new Int32Array(g.length).fill(-1), P = [], F = [], voisins = [];
  const aretes = [], c = new Float32Array(8);
  for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) aretes.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let dedans = 0, m = 0;
    for (let a = 0; a < 8; a++) if ((c[a] = g[id(i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2))]) < 0) dedans++;
    if (dedans === 0 || dedans === 8) continue;
    const s = [0, 0, 0];
    for (const [a, b] of aretes) if (c[a] < 0 !== c[b] < 0) {
      const t = c[a] / (c[a] - c[b]);
      for (let d = 0; d < 3; d++) s[d] += ((a >> d) & 1) + t * (((b >> d) & 1) - ((a >> d) & 1));
      m++;
    }
    som[id(i, j, k)] = P.length / 3;
    voisins.push(proches.get(bloc(i, j, k)));
    P.push(min[0] + (i + s[0] / m) * pas, min[1] + (j + s[1] / m) * pas, min[2] + (k + s[2] / m) * pas);
  }
  const quad = (a, b, c, d, r) => (r ? F.push(a, c, b, a, d, c) : F.push(a, b, c, a, c, d));
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = g[id(i, j, k)] < 0;
    if (o !== g[id(i + 1, j, k)] < 0) quad(som[id(i, j - 1, k - 1)], som[id(i, j, k - 1)], som[id(i, j, k)], som[id(i, j - 1, k)], !o);
    if (o !== g[id(i, j + 1, k)] < 0) quad(som[id(i - 1, j, k - 1)], som[id(i - 1, j, k)], som[id(i, j, k)], som[id(i, j, k - 1)], !o);
    if (o !== g[id(i, j, k + 1)] < 0) quad(som[id(i - 1, j - 1, k)], som[id(i, j - 1, k)], som[id(i, j, k)], som[id(i - 1, j, k)], !o);
  }
  return { P, F, voisins };
}

/** Le pelage de Milo, calculé par pixel à partir de la position debout : rayures, « M », menton et poitrail blancs. */
const PELAGE = /* glsl */ `
  float h3(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float bande(float x, float l) { return smoothstep(l, l + .28, sin(x)); }
  vec3 milo(vec3 p) {
    float ax = abs(p.x), flou = n3(p * 20.), grain = n3(p * vec3(240., 240., 60.)), meche = n3(p * vec3(90., 90., 26.));
    vec3 roux = vec3(.53, .212, .062), sombre = vec3(.30, .088, .02), clair = vec3(.76, .43, .18), creme = vec3(.90, .74, .55), blanche = vec3(.95, .89, .81);
    float tete = smoothstep(.355, .39, p.y + (p.z - .2) * .25) * smoothstep(.16, .2, p.z), corps = (1. - tete) * step(-.27, p.z), r = 0.;
    // dos soutenu, flancs plus clairs
    vec3 c = mix(roux, clair, corps * smoothstep(.34, .17, p.y) * .55);
    // flancs : tigrures fines et cassées, fondues dans le poil ; une raie sombre le long du dos
    float trame = bande(p.z * 88. + ax * 30. + flou * 5., .1) * (.55 + .45 * smoothstep(.35, .6, n3(p * vec3(14., 26., 14.))));
    r = max(r, corps * smoothstep(.15, .26, p.y) * .52 * trame);
    r = max(r, corps * smoothstep(.055, .01, ax) * smoothstep(.36, .41, p.y) * .7);
    // colliers sur le poitrail
    r = max(r, corps * smoothstep(.16, .2, p.z) * .42 * bande(p.y * 92. + ax * 34. + flou * 3., .25));
    // pattes baguées, plus claires à l'intérieur
    float patte = smoothstep(.2, .14, p.y) * step(-.3, p.z) * smoothstep(.02, .04, ax);
    c = mix(c, clair, patte * .6);
    c = mix(c, creme, patte * smoothstep(.075, .045, ax) * .6);
    r = max(r, patte * .55 * bande(p.y * 112. + flou * 2., .3) * smoothstep(.055, .085, p.y));
    // queue annelée, bout foncé
    float queue = smoothstep(-.27, -.31, p.z) * step(.3, p.y);
    c = mix(c, clair, queue * .3);
    r = max(r, queue * .72 * max(bande(p.z * 66. + flou * 1.4, .05), smoothstep(-.6, -.63, p.z)));
    // tête : le M du front, qui file vers la nuque
    float front = tete * smoothstep(.489, .507, p.y), onde = (flou - .5) * .006, m = 1. - smoothstep(.0028, .0068, abs(ax - .009 - smoothstep(.5, .56, p.y) * .006 + onde));
    m = max(m, 1. - smoothstep(.003, .007, abs(ax - .0265 - (p.y - .5) * .1 + onde)));
    m = max(m, 1. - smoothstep(.003, .0075, abs(ax - .045 - (p.y - .5) * .2 - onde)));
    m = max(m, 1. - smoothstep(.003, .0075, abs(ax - .065 - (p.y - .5) * .3 + onde)));
    r = max(r, front * m * .9);
    // joues : le trait qui part du coin de l'œil, puis les volutes
    float joue = tete * smoothstep(.06, .076, ax);
    r = max(r, joue * .85 * (1. - smoothstep(.003, .008, abs(p.y - .463 + (.3 - p.z) * .22 + onde))));
    r = max(r, joue * .6 * (1. - smoothstep(.003, .009, abs(length(vec2(p.y - .452, (p.z - .262) * .8)) - .034 + onde))) * step(p.y, .462));
    c = mix(c, clair, tete * .22 + joue * smoothstep(.47, .42, p.y) * .4);
    // lunettes crème autour des yeux
    vec2 o = vec2(ax - .045, (p.y - .463) * .95);
    c = mix(c, creme, tete * step(.28, p.z) * .4 * (1. - smoothstep(.018, .034, length(o))));
    // museau et menton blancs, arête du nez rousse
    vec3 q = (p - vec3(0., .413, .35)) / vec3(.056, .032, .05);
    float museau = smoothstep(1.25, .75, length(q) + (meche - .5) * .25) * tete;
    r *= 1. - museau;
    c = mix(c, vec3(1.08, .98, .87), museau);
    c = mix(c, roux, tete * smoothstep(.017, .009, ax) * smoothstep(.44, .456, p.y) * smoothstep(.325, .35, p.z) * .9);
    // plastron et ventre crème, au bord effiloché
    vec3 b = (p - vec3(0., .32, .235)) / vec3(.055, .085, .075);
    float plastron = smoothstep(1.35, .75, length(b) + (meche - .5) * .16) * (1. - tete);
    r *= 1. - plastron * .9;
    c = mix(c, vec3(1.05, .93, .79), plastron * .92);
    c = mix(c, creme, smoothstep(.2, .155, p.y + (meche - .5) * .03) * smoothstep(.085, .04, ax) * corps * .8);
    // bouts de pattes, avec les doigts dessinés
    c = mix(c, creme, smoothstep(.062, .036, p.y) * (1. - tete) * .8);
    float bout = p.z > 0. ? smoothstep(.196, .206, p.z) : smoothstep(-.132, -.122, p.z), doigt = abs(abs(ax - (p.z > 0. ? .072 : .083)) - .0105);
    r = max(r, bout * smoothstep(.058, .05, p.y) * (1. - smoothstep(.001, .0034, doigt)) * .75);
    c = mix(c, sombre, r);
    return c * (.74 + .3 * grain + .24 * meche);
  }`;

const lisse = (t) => t * t * (3 - 2 * t);

// Poses : hauteur du bassin, puis rotations [x, y, z] par os.
const deux = (o) => Object.fromEntries(Object.entries(o).flatMap(([k, [x, y = 0, z = 0]]) => (/^a[vr]\d/.test(k) ? [[k.replace(/(\d)/, 'G$1'), [x, y, z]], [k.replace(/(\d)/, 'D$1'), [x, -y, -z]]] : [[k, [x, y, z]]])));
const POSES = {
  debout: { h: 0.3, ...deux({ q1: [0.72], q2: [0.42], q3: [0.16], q4: [-0.35], q5: [-0.55] }) },
  // en l'air : il s'étire vers le haut, puis tend les pattes avant pour se recevoir
  monte: { h: 0.3, ...deux({ bassin: [-0.5], dos: [0.06], poitrail: [0.06], cou: [0.12], tete: [0.2], av1: [-0.95], av2: [0.75], av3: [0.5], ar1: [0.75], ar2: [-0.55], ar3: [0.5], ar4: [0.5], q1: [-0.2], q2: [0.15], q3: [0.15] }) },
  descend: { h: 0.3, ...deux({ bassin: [0.42], dos: [-0.05], poitrail: [-0.05], cou: [-0.25], tete: [-0.1], av1: [-0.8], av2: [0.1], av3: [0.3], ar1: [-0.6], ar2: [1.0], ar3: [-0.8], ar4: [0.5], q1: [0.7], q2: [0.3], q3: [0.1] }) },
  assis: { h: 0.132, z: 0.045, ...deux({ bassin: [-0.57], dos: [0.02], poitrail: [0.01], cou: [0.3], tete: [0.3], av1: [0.54], av2: [0.02], av3: [0], ar1: [-0.68], ar2: [1.62], ar3: [-1.55], ar4: [1.33], q1: [-0.49, 0.44, 0.44], q2: [0.24, 0.74, 0.7], q3: [0.28, 0.67, 0.31], q4: [0.05, 0.5, 0.06], q5: [0.16, 0.35, 0.02] }) },
  couche: { h: 0.122, ...deux({ bassin: [0], dos: [0], poitrail: [-0.05], cou: [-0.06], tete: [0.05], av1: [-1.02, 0, 0.08], av2: [-0.46], av3: [1.3], ar1: [-0.95, 0, 0.3], ar2: [1.75], ar3: [-1.55], ar4: [0.75], q1: [-0.62, 0.8], q2: [0.25, 0.75], q3: [0.1, 0.6], q4: [0, 0.5], q5: [0, 0.45] }) },
  dort: { h: 0.115, ...deux({ bassin: [0, -0.35], dos: [0, 0.72], poitrail: [0.08, 0.66], cou: [0.62, 0.62], tete: [0.42, 0.4, 0.22], av1: [0.75, 0, 0.1], av2: [-2.2], av3: [1.35], ar1: [-1, 0, 0.25], ar2: [1.75], ar3: [-1.5], ar4: [0.75], q1: [-0.62, -1.05], q2: [0.2, -0.85], q3: [0.12, -0.75], q4: [0.06, -0.7], q5: [0, -0.6] }) },
};

/* ---------- la marche : on pose le pied au sol, et la patte s'y adapte ---------- */

const entre = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mele = (a, b, t) => a + (b - a) * t;
/** L'allure pour une vitesse : foulée (m), part du temps au sol, et de la marche (0) au trot (1). */
export function allure(v) {
  const trot = entre(0.6, 1.05, v);
  return { foulee: 0.11 + 0.1 * Math.min(1, v / 0.7), sol: mele(0.64, 0.52, trot), trot };
}
/** Où est un pied à l'instant u du cycle : au sol il recule à la vitesse exacte du corps, puis se lève et revient devant. */
function pas(u, { foulee: f, sol }, haut) {
  u -= Math.floor(u);
  if (u < sol) { const s = u / sol; return { z: f / 2 - f * s, y: 0, sol: s, air: 0 }; }
  const s = (u - sol) / (1 - sol), m = (-f * (1 - sol)) / sol, s2 = s * s, s3 = s2 * s;
  return { z: (2 * s3 - 3 * s2 + 1) * (-f / 2) + (s3 - 2 * s2 + s) * m + (3 * s2 - 2 * s3) * (f / 2) + (s3 - s2) * m, y: haut * Math.sin(Math.PI * s ** 0.8), sol: 1, air: s };
}
/** Deux segments qui rejoignent un point (y, z) : angles de chacun. `sens` : coude vers l'arrière (1), genou vers l'avant (-1). */
function plier(u0, v0, y, z, sens) {
  const l1 = Math.hypot(...u0), l2 = Math.hypot(...v0), D = Math.hypot(y, z), d = Math.min(Math.max(D, Math.abs(l1 - l2) + 0.004), l1 + l2 - 0.0008);
  const a = Math.atan2(z, y) + sens * Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)), b = Math.atan2((z * d) / D - l1 * Math.sin(a), (y * d) / D - l1 * Math.cos(a));
  return [tour(a - Math.atan2(u0[1], u0[0])), tour(b - Math.atan2(v0[1], v0[0]))];
}
const tour = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const segment = (a, b) => [OS[b][2] - OS[a][2], OS[b][3] - OS[a][3]];

export function creerMilo() {
  const { P, F, voisins } = mailler(0.0125), n = P.length / 3;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('repos', new THREE.Float32BufferAttribute(P, 3));
  geo.setIndex(F);
  const N = new Float32Array(P.length), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), e = 0.004, v = V();
  for (let i = 0; i < n; i++) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], q = voisins[i];
    v.set(champ(x + e, y, z, q) - champ(x - e, y, z, q), champ(x, y + e, z, q) - champ(x, y - e, z, q), champ(x, y, z + e, q) - champ(x, y, z - e, q)).normalize().toArray(N, 3 * i);
    // chaque sommet suit surtout l'os du volume le plus proche
    const par = new Map();
    for (const p of q) par.set(p.os, Math.max(par.get(p.os) ?? 0, Math.exp(-46 * Math.max(0, distance(p, x, y, z) + 0.02))));
    const top = [...par].sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((a, b) => a + b[1], 0);
    top.forEach(([os, w], k) => { si[4 * i + k] = os; sw[4 * i + k] = w / s; });
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));

  const mat = new THREE.MeshStandardMaterial({ roughness: 0.92 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 repos; varying vec3 vRepos;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRepos = repos;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRepos;${PELAGE}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = milo(vRepos);')
      // le poil accroche la lumière : la surface n'est jamais lisse
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 pp = vRepos * vec3(150., 150., 42.);\nnormal = normalize(normal + (vec3(n3(pp), n3(pp + 17.), n3(pp + 41.)) - .5) * .5);')
      // un liseré de lumière dans les poils
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 2.6) * .5 * (ambientLightColor + .15);\n#include <opaque_fragment>');
  };

  const os = {}, racine = new THREE.Group();
  for (const [k, [parent]] of Object.entries(OS)) {
    const b = (os[k] = new THREE.Bone());
    b.name = k;
    b.position.copy(pos(k)).sub(parent ? pos(parent) : V(0, 0, 0));
    (parent ? os[parent] : racine).add(b);
  }
  racine.updateMatrixWorld(true);
  const corps = new THREE.SkinnedMesh(geo, mat);
  corps.castShadow = corps.receiveShadow = true;
  corps.frustumCulled = false;
  racine.add(corps);
  corps.bind(new THREE.Skeleton(Object.values(os)), new THREE.Matrix4());

  /* la tête : oreilles, yeux, truffe et moustaches, rigides */
  os.tete.scale.setScalar(1.17); // une grosse tête, de grands yeux : c'est ce qui le rend mignon
  const T = new THREE.Group();
  T.position.copy(pos('tete')).negate();
  os.tete.add(T);
  /** Le point de la peau le plus en avant, à cet endroit du visage. */
  const peau = (x, y) => { let z = 0.5; for (let i = 0, d; i < 60 && (d = champ(x, y, z)) > 0.0003; i++) z -= d * 0.7; return z; };
  const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const teinter = (g, f) => {
    const a = g.attributes.position, c = new THREE.Color(), t = [];
    for (let i = 0; i < a.count; i++) f(c, a.getX(i), a.getY(i), a.getZ(i)).toArray(t, 3 * i);
    return g.setAttribute('color', new THREE.Float32BufferAttribute(t, 3));
  };
  const C = (h) => new THREE.Color(h), teintes = { dos: C('#b8692c'), pointe: C('#9a5120'), rose: C('#dc9c88'), creme: C('#f3dfc6') };
  const poils = []; // moustaches et duvet des oreilles, réunis en une pièce
  const trait = (a, b, c, r) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, b, c), 7, r, 4);
  const oreille = (s) => {
    const forme = (w, h, d, f) => {
      const g = new THREE.ConeGeometry(w, h, 20, 7, true);
      g.scale(1, 1, d).translate(0, h / 2, 0);
      const a = g.attributes.position; // les bords s'arrondissent, la pointe est mousse et part un peu vers l'arrière
      for (let i = 0; i < a.count; i++) { const y = a.getY(i) / h; a.setX(i, a.getX(i) * (1 + 0.42 * Math.sin(y * Math.PI))); a.setY(i, a.getY(i) - Math.max(0, y - 0.85) * h * 0.5); a.setZ(i, a.getZ(i) - y * y * 0.014); }
      g.computeVertexNormals();
      return teinter(g, (c, x, y) => f(c, y / h));
    };
    const o = new THREE.Group(), peinte = std('#fff', { side: THREE.DoubleSide, vertexColors: true });
    const dos = new THREE.Mesh(forme(0.043, 0.094, 0.45, (c, y) => c.lerpColors(teintes.dos, teintes.pointe, y * y)), peinte), creux = new THREE.Mesh(forme(0.036, 0.081, 0.34, (c, y) => c.lerpColors(teintes.creme, teintes.rose, Math.min(1, y * 2.4))), peinte);
    creux.position.set(0, 0.003, 0.0085);
    dos.castShadow = true;
    o.add(dos, creux);
    o.position.set(s * 0.061, 0.513, 0.255);
    o.rotation.set(-0.06, s * 0.42, -s * 0.4);
    o.updateMatrix();
    for (let i = 0; i < 5; i++) { // le duvet part du bord intérieur et s'ouvre en éventail
      const u = i / 4, x = -s * (0.03 - u * 0.045);
      poils.push(trait(V(x, 0.004, 0.016), V(x * 0.7 + s * 0.004, 0.022 + 0.012 * Math.sin(u * 3), 0.025), V(x * 0.35 + s * u * 0.012, 0.045 + 0.014 * Math.sin(u * 3.1), 0.016), 0.0007).applyMatrix4(o.matrix));
    }
    return o;
  };
  const oreilles = [oreille(1), oreille(-1)];
  const contour = std('#3b2013'), paupiere = std('#c58a4e'), pupille = { value: 0.4 };
  // l'œil : doré près de la pupille, vert ensuite, cerné de vert sombre, avec les fibres de l'iris
  const oeil = std('#fff', { roughness: 0.07 });
  oeil.onBeforeCompile = (s) => {
    s.uniforms.pupille = pupille;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOeil;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOeil = position / .0188;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOeil; uniform float pupille;').replace('#include <color_fragment>', `
      float d = length(vOeil.xy), fibre = .88 + .16 * sin(atan(vOeil.y, vOeil.x) * 34.) * sin(atan(vOeil.y, vOeil.x) * 13. + 1.);
      vec3 iris = mix(vec3(.50, .40, .12), vec3(.30, .34, .12), smoothstep(.5, .85, d)) * fibre;
      iris = mix(iris, vec3(.07, .11, .03), smoothstep(.78, .98, d) * .9);
      diffuseColor.rgb = mix(vec3(.004), iris, smoothstep(.92, 1.06, length(vOeil.xy / vec2(mix(.54, .72, pupille), mix(.6, .72, pupille)))));`);
  };
  const yeux = [1, -1].map((s) => {
    const o = new THREE.Group();
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0188, 28, 20), oeil);
    const reflet = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff' }));
    reflet.position.set(0.005, 0.007, 0.0158);
    const cerne = new THREE.Mesh(new THREE.SphereGeometry(0.0209, 24, 16), contour);
    cerne.position.z = -0.0062;
    // paupière : une coquille rousse qui descend
    const paup = new THREE.Mesh(new THREE.SphereGeometry(0.0207, 24, 12, 0, 7, 0, Math.PI / 2), paupiere);
    o.add(cerne, iris, reflet, paup);
    o.scale.set(1.16, 1.08, 0.85);
    o.position.set(s * 0.045, 0.463, peau(s * 0.045, 0.463) - 0.0092);
    iris.rotation.y = -s * 0.24; // les yeux sont sur les côtés, mais le regard va droit devant
    o.rotation.set(0, s * 0.42, s * 0.08);
    o.userData.paup = paup;
    return o;
  });
  const truffe = new THREE.Mesh(new THREE.SphereGeometry(0.0088, 16, 12), std('#d98880', { roughness: 0.42 }));
  truffe.scale.set(1.25, 0.8, 0.7);
  truffe.position.set(0, 0.449, peau(0, 0.449) + 0.001);
  // la bouche : un trait sous la truffe, puis deux petites babines qui remontent
  const lev = (x, y) => V(x, y, peau(x, y) + 0.0006), brun = std('#7d4334'), bouche = new THREE.Group();
  bouche.add(new THREE.Mesh(trait(lev(0, 0.442), lev(0, 0.437), lev(0, 0.431), 0.0012), brun));
  for (const s of [1, -1]) bouche.add(new THREE.Mesh(trait(lev(0, 0.431), lev(s * 0.01, 0.42), lev(s * 0.021, 0.4275), 0.0012), brun));
  for (const s of [1, -1]) {
    for (let i = 0; i < 6; i++) { const y = 0.436 - (i % 3) * 0.007, x = 0.026 + (i > 2 ? 0.009 : 0); poils.push(trait(V(s * x, y, peau(x, y)), V(s * 0.1, y + 0.02 - i * 0.007, 0.375 - i * 0.004), V(s * (0.182 - i * 0.007), y + 0.004 - i * 0.012, 0.325 - i * 0.006), 0.0005)); }
  }
  const moustaches = new THREE.Mesh(mergeGeometries(poils), new THREE.MeshBasicMaterial({ color: '#f4ead9' }));
  T.add(...oreilles, ...yeux, truffe, bouche, moustaches);

  /* pose : on glisse de l'une à l'autre */
  const cible = {}, actuel = {};
  for (const k of noms) actuel[k] = V(0, 0, 0), cible[k] = V(0, 0, 0);
  let h = 0.3, dz = 0, pose = 'debout', cycle = 0, marche = 0, ancre = 0, clin = 2, ferme = 0;
  const regard = V(0, 0, 0), M = new THREE.Matrix4(), W = V();
  /** @param o { pose, vitesse (m/s), lacet et tangage voulus de la tête, nuit (0 à 1), sec : sans transition } */
  function animer(t, dt, o) {
    pose = o.pose;
    const vit = pose === 'debout' ? o.vitesse ?? 0 : 0, al = allure(vit), avance = vit > 0.01 ? 1 : 0;
    const p = POSES[pose], k = o.sec ? 1 : 1 - Math.exp(-dt * (pose === 'monte' || pose === 'descend' ? 13 : 5.5));
    for (const n of noms) cible[n].set(...(p[n] ?? [0, 0, 0]));
    marche = o.sec ? avance : THREE.MathUtils.damp(marche, avance, 9, dt);
    ancre = o.sec ? +(pose === 'assis') : THREE.MathUtils.damp(ancre, +(pose === 'assis'), 8, dt); // assis, les quatre pieds restent posés
    cycle += (dt * vit * al.sol) / al.foulee; // la cadence découle de la vitesse : les pieds ne glissent pas
    // ordre des appuis : arrière gauche, avant gauche, arrière droit, avant droit ; au trot, les diagonales ensemble
    const T = 2 * Math.PI, a = cycle * T, retard = mele(0.25, 0.5, al.trot), bras = Math.cos(a - retard * T), hanche = Math.cos(a);
    cible.bassin.y -= 0.09 * hanche * marche; cible.dos.y += 0.09 * hanche * marche;
    cible.poitrail.y -= 0.08 * bras * marche; cible.cou.y += 0.08 * bras * marche;
    const roulis = 0.05 * Math.cos(a - 0.32 * T) * marche;
    cible.bassin.z += roulis; cible.dos.z -= roulis * 1.5; cible.poitrail.z += roulis * 0.5;
    cible.poitrail.x += 0.02 * Math.cos(2 * a) * marche;
    cible.cou.x += (0.24 - 0.02 * Math.cos(2 * a)) * marche; cible.tete.x -= 0.2 * marche;
    for (let i = 0; i < 5; i++) cible[`q${i + 1}`].y += 0.1 * Math.sin(a - i * 0.75) * marche;
    const souffle = Math.sin(t * (pose === 'dort' ? 1.5 : 2.4)) * 0.012;
    cible.dos.x += souffle;
    ['q1', 'q2', 'q3', 'q4', 'q5'].forEach((n, i) => { cible[n].y += Math.sin(t * 1.5 - i * 0.65) * (pose === 'dort' ? 0.02 : 0.13 - 0.09 * marche); });
    if (pose !== 'dort') {
      regard.x = THREE.MathUtils.damp(regard.x, THREE.MathUtils.clamp(o.tangage ?? 0, -0.45, 0.5), 5, dt);
      regard.y = THREE.MathUtils.damp(regard.y, THREE.MathUtils.clamp(o.lacet ?? 0, -1.1, 1.1), 5, dt);
      cible.tete.x += regard.x * 0.6; cible.tete.y += regard.y * 0.6;
      cible.cou.x += regard.x * 0.4; cible.cou.y += regard.y * 0.4;
    }
    // la colonne suit la foulée de près, le reste glisse d'une pose à l'autre
    for (const n of noms) { actuel[n].lerp(cible[n], n[0] === 'a' || o.sec ? k : Math.max(k, marche * Math.min(1, dt * 14))); os[n].rotation.set(actuel[n].x, actuel[n].y, actuel[n].z, 'YXZ'); }
    h += (p.h - h) * k;
    dz += ((p.z ?? 0) - dz) * k;
    os.bassin.position.set(0, h - (0.007 - 0.004 * Math.cos(2 * a - 0.6)) * marche, OS.bassin[3] + dz);
    const tenue = Math.max(marche, ancre);
    if (tenue > 0.01) {
      M.identity();
      let penche = 0;
      for (const [porteur, avant] of [['bassin', 0], ['dos'], ['poitrail', 1]]) {
        os[porteur].updateMatrix();
        M.multiply(os[porteur].matrix);
        penche += os[porteur].rotation.x;
        if (avant === undefined) continue;
        const inv = M.clone().invert();
        for (const [c, demi] of [['G', 0], ['D', 0.5]]) {
          const n = (avant ? 'av' : 'ar') + c, e = pas(cycle + demi - (avant ? retard : 0), al, avant ? 0.05 : 0.036);
          // le talon se lève en fin d'appui, le pied se replie, puis se rouvre avant de se poser
          const pied = e.air ? mele(mele(0.65, 1.15, entre(0, 0.3, e.air)), 0, entre(0.3, 0.92, e.air)) : 0.65 * entre(0.72, 1, e.sol), leve = pied * marche, bout = OS[n + (avant ? 3 : 4)];
          W.set(bout[1], bout[2] + (e.y + 0.035 * Math.sin(pied) * (1 - e.air)) * marche, bout[3] + (e.z + (avant ? 0.012 : -0.04)) * marche + (avant ? 0 : 0.165 * ancre));
          let angles;
          if (avant) {
            os[n + 1].position.z = OS[n + 1][3] - OS.poitrail[3] + 0.38 * e.z * marche; // l'omoplate accompagne la foulée
            W.applyMatrix4(inv).sub(os[n + 1].position);
            const [x, y] = plier(segment(n + 1, n + 2), segment(n + 2, n + 3), W.y, W.z, 1);
            angles = [x, y - x, leve - penche - y];
          } else {
            const jarret = (e.air ? mele(0.42, -0.12, entre(0, 0.75, e.air)) : mele(-0.12, 0.42, entre(0.35, 1, e.sol))) * marche - 0.97 * ancre, [jy, jz] = segment(n + 4, n + 3);
            W.y += jy * Math.cos(jarret) - jz * Math.sin(jarret); W.z += jy * Math.sin(jarret) + jz * Math.cos(jarret);
            W.applyMatrix4(inv).sub(os[n + 1].position);
            const [x, y] = plier(segment(n + 1, n + 2), segment(n + 2, n + 3), W.y, W.z, -1);
            angles = [x, y - x, jarret - penche - y, leve - jarret];
          }
          angles.forEach((x, i) => { const r = os[n + (i + 1)].rotation; r.set(mele(r.x, x, tenue), r.y * (1 - tenue), mele(r.z, i ? 0 : (avant ? 0 : (demi ? -0.3 : 0.3) * ancre) - os[porteur].rotation.z, tenue)); });
        }
      }
    }
    // clignements ; content, il plisse les yeux
    clin -= dt;
    if (clin < -0.14) clin = 2 + Math.random() * 4;
    const voulu = pose === 'dort' ? 1 : clin < 0 ? 1 : o.content ? 0.72 : 0.06;
    ferme = o.sec ? voulu : THREE.MathUtils.damp(ferme, voulu, 22, dt);
    // pupilles ovales au soleil, toutes rondes le soir
    pupille.value = 0.45 + 0.55 * (o.nuit ?? 0);
    for (const y of yeux) y.userData.paup.rotation.x = -1.12 + ferme * 2.3;
    oreilles.forEach((x, i) => { x.rotation.y = (i ? -1 : 1) * (0.42 + 0.25 * Math.max(0, Math.sin(t * 0.7 + i * 2) - 0.93) * 14 * 0.3); });
  }
  animer(0, 0, { pose: 'debout', sec: true });
  return { objet: racine, animer, tete: os.tete, sommets: n };
}

/* ---------- sa vie dans la pièce ---------- */

// où il aime être : position, pied (d'où il saute), cap, pose
const COINS = {
  tapis: { p: [-1.15, 0.024, 0.8], cap: 0.75, pose: 'couche' },
  fenetre: { p: [0.35, 0, -0.75], cap: 0.6, pose: 'assis' },
  panier: { p: [-1.95, 0.48, 2.02], pied: [-1.35, 1.6], cap: 0.9, pose: 'dort' },
  litiere: { p: [-2.42, 0, 1.52], cap: -0.85, pose: 'debout' },
  tamtrambus: { p: [-0.28, 1.49, -2.4], pied: [-0.05, -1.55], cap: 0.35, pose: 'couche' },
  muscouns: { p: [1.52, 0.03, -0.62], cap: 0.35, pose: 'assis' },
  liftmaster: { p: [1.72, 0.02, 2.24], cap: 0.55, pose: 'assis' },
  projets: { p: [-2.78, 0.53, 0.62], pied: [-2.05, 0.62], cap: 1.35, pose: 'assis' },
};
const PASSAGE = V(-0.1, 0, 0.35); // le milieu de la pièce, d'où tout est accessible en ligne droite

export function creerVie(milo) {
  const m = milo.objet, w = V(), o = { pose: 'dort' };
  let coin = 'panier', route = [], cap = COINS.panier.cap, attente = 20, libre = true, content = 0, saut = null, apres = null;
  m.position.set(...COINS.panier.p);
  m.rotation.y = cap;

  function aller(nom, suite) {
    if (nom === coin && !route.length) { suite?.(); return; }
    const de = COINS[coin], a = COINS[nom], vers = V(...a.p), pied = a.pied && V(a.pied[0], 0, a.pied[1]);
    route = [];
    if (m.position.y > 0.2 && de.pied) route.push(V(de.pied[0], 0, de.pied[1]));
    const depart = route[0] ?? m.position, but = pied ?? vers;
    if (Math.hypot(depart.x - but.x, depart.z - but.z) > 1.6) route.push(PASSAGE.clone());
    if (pied) route.push(pied);
    route.push(vers);
    coin = nom;
    apres = suite;
  }
  /** Téléporte Milo : au chargement, ou quand les animations sont coupées. */
  function poser(nom) { coin = nom; route = []; saut = null; m.position.set(...COINS[nom].p); m.rotation.y = cap = COINS[nom].cap; milo.animer(0, 0, { pose: COINS[nom].pose, sec: true }); }

  function animer(t, dt, camera, nuit) {
    content = Math.max(0, content - dt);
    let vitesse = 0;
    if (saut) {
      saut.u = Math.min(1, saut.u + dt / 0.55);
      const u = lisse(saut.u), haut = Math.max(saut.a.y, saut.b.y) + 0.22, y = saut.a.y + (saut.b.y - saut.a.y) * u;
      m.position.set(saut.a.x + (saut.b.x - saut.a.x) * u, y + Math.sin(saut.u * Math.PI) * (haut - Math.max(y, Math.min(saut.a.y, saut.b.y))) * 0.8, saut.a.z + (saut.b.z - saut.a.z) * u);
      vitesse = 0.6;
      o.pose = saut.u < 0.5 ? 'monte' : 'descend';
      if (saut.u === 1) { m.position.copy(saut.b); saut = null; }
    } else if (route.length) {
      const b = route[0], dx = b.x - m.position.x, dz = b.z - m.position.z, d = Math.hypot(dx, dz), voulu = Math.atan2(dx, dz);
      const e = Math.atan2(Math.sin(voulu - cap), Math.cos(voulu - cap));
      if (d > 0.05) cap += e * Math.min(1, dt * 7);
      if (d > 0.05 && Math.abs(e) < 0.5 && Math.abs(b.y - m.position.y) > 0.15) { saut = { a: m.position.clone(), b, u: 0 }; route.shift(); }
      else {
        const v = Math.abs(b.y - m.position.y) > 0.15 ? 0 : Math.min(d / Math.max(dt, 1e-3), libre ? 0.62 : 1.15) * Math.max(0, 1 - Math.abs(e));
        m.position.x += Math.sin(cap) * v * dt;
        m.position.z += Math.cos(cap) * v * dt;
        m.position.y += (b.y - m.position.y) * Math.min(1, dt * 6);
        vitesse = Math.max(v, 0.2);
        if (d < 0.06) { route.shift(); if (!route.length) { attente = 14 + Math.random() * 16; apres?.(); apres = null; } }
      }
    } else {
      const v = COINS[coin].cap;
      cap += Math.atan2(Math.sin(v - cap), Math.cos(v - cap)) * Math.min(1, dt * 4);
      if (libre && (attente -= dt) < 0) {
        const choix = nuit > 0.5 ? ['panier', 'panier', 'tapis', 'tamtrambus'] : Object.keys(COINS).filter((c) => c !== 'litiere');
        aller(choix[Math.floor(Math.random() * choix.length)]);
        attente = 15 + Math.random() * 15;
      }
    }
    m.rotation.y = cap;
    // il suit la caméra des yeux, sauf s'il faudrait se tordre le cou
    milo.tete.getWorldPosition(w).negate().add(camera);
    const lacet = Math.atan2(Math.sin(Math.atan2(w.x, w.z) - cap), Math.cos(Math.atan2(w.x, w.z) - cap)), voit = Math.abs(lacet) < 1.5 && !vitesse;
    if (!saut) o.pose = vitesse ? 'debout' : COINS[coin].pose === 'dort' && (content || !libre) ? 'couche' : COINS[coin].pose;
    o.vitesse = vitesse;
    o.lacet = voit ? lacet : 0;
    o.tangage = voit ? -Math.atan2(w.y, Math.hypot(w.x, w.z)) : 0;
    o.content = content > 0;
    o.nuit = nuit;
    milo.animer(t, dt, o);
  }
  return {
    animer, aller, poser,
    /** Pendant la visite, il reste où on l'envoie ; ensuite il reprend ses affaires. */
    suivre(nom) { libre = !nom; if (nom) aller(nom); else attente = 6; },
    caresser() { content = 4; if (coin === 'panier') attente = Math.max(attente, 8); },
  };
}
