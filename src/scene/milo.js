// Milo. Corps sculpté par distances (des volumes qui fondent les uns dans les autres), maillé au chargement,
// puis attaché à un squelette : il marche, s'assoit, s'allonge et dort.
import * as THREE from 'three';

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
  ['bassin', V(0, 0.3, -0.18), V(0, 0.295, -0.08), 0.118, 0.122, 0.98], ['dos', V(0, 0.295, -0.08), V(0, 0.29, 0.03), 0.122, 0.12, 0.98], ['poitrail', V(0, 0.29, 0.03), V(0, 0.3, 0.15), 0.12, 0.1, 0.95],
  ['cou', V(0, 0.32, 0.17), V(0, 0.42, 0.25), 0.082, 0.078, 1], ['tete', V(0, 0.468, 0.262), V(0, 0.462, 0.285), 0.088, 0.084, 1.12], ['tete', V(0.02, 0.427, 0.35), V(-0.02, 0.427, 0.35), 0.027, 0.027, 1],
  ['tete', V(0, 0.408, 0.338), V(0, 0.404, 0.32), 0.022, 0.026, 1], ['tete', V(0, 0.486, 0.325), V(0, 0.449, 0.366), 0.019, 0.012, 1], ['tete', V(0.044, 0.436, 0.29), V(-0.044, 0.436, 0.29), 0.046, 0.046, 1],
];
for (const [c, s] of [['G', 1], ['D', -1]]) VOLUMES.push(
  [`av${c}1`, V(s * 0.062, 0.27, 0.13), V(s * 0.068, 0.15, 0.142), 0.062, 0.038, 1], [`av${c}2`, V(s * 0.068, 0.15, 0.142), V(s * 0.068, 0.045, 0.148), 0.037, 0.03, 1], [`av${c}3`, V(s * 0.068, 0.03, 0.15), V(s * 0.068, 0.026, 0.185), 0.031, 0.029, 0.95],
  [`ar${c}1`, V(s * 0.062, 0.27, -0.17), V(s * 0.078, 0.18, -0.13), 0.09, 0.062, 0.85], [`ar${c}2`, V(s * 0.08, 0.16, -0.13), V(s * 0.08, 0.085, -0.2), 0.048, 0.03, 1], [`ar${c}3`, V(s * 0.08, 0.08, -0.205), V(s * 0.08, 0.035, -0.19), 0.029, 0.027, 1], [`ar${c}4`, V(s * 0.08, 0.029, -0.19), V(s * 0.08, 0.026, -0.14), 0.03, 0.029, 0.95],
);
const q = ['q1', 'q2', 'q3', 'q4', 'q5'].map(pos);
q.forEach((p, i) => VOLUMES.push([`q${i + 1}`, i ? p : V(0, 0.33, -0.23), q[i + 1] ?? V(0, 0.4, -0.655), 0.036 - i * 0.0015, 0.0345 - i * 0.0015, 1]));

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
    float ax = abs(p.x), flou = n3(p * 22.), poil = n3(p * vec3(260., 90., 90.));
    vec3 roux = vec3(.72, .285, .07), sombre = vec3(.43, .125, .025), clair = vec3(.86, .50, .21), creme = vec3(.96, .86, .70);
    float tete = smoothstep(.355, .385, p.y + (p.z - .2) * .25) * smoothstep(.17, .2, p.z);
    float r = 0.;
    vec3 c = roux;
    // flancs : rayures courbes, estompées vers le ventre
    float flanc = smoothstep(.17, .27, p.y) * (1. - tete) * step(-.27, p.z);
    r = max(r, flanc * .5 * bande(p.z * 78. + ax * 22. + flou * 4.2, .3));
    r = max(r, (1. - tete) * step(-.27, p.z) * smoothstep(.05, .0, ax) * smoothstep(.36, .4, p.y) * .75);
    // pattes baguées
    float patte = smoothstep(.2, .15, p.y) * step(-.3, p.z) * smoothstep(.02, .04, ax);
    r = max(r, patte * .6 * bande(p.y * 118. + flou * 1.6, .3) * smoothstep(.05, .08, p.y));
    c = mix(c, clair, patte * .5);
    // queue annelée
    float queue = smoothstep(-.27, -.31, p.z) * step(.3, p.y);
    c = mix(c, clair, queue * .35);
    r = max(r, queue * .85 * bande(p.z * 74. + flou, .1));
    // tête : le M du front, puis les joues
    float front = tete * smoothstep(.485, .505, p.y);
    float m = 1. - smoothstep(.004, .0085, abs(ax - .012 - smoothstep(.5, .56, p.y) * .008));
    m = max(m, 1. - smoothstep(.004, .008, abs(ax - .036 - (p.y - .5) * .12)));
    m = max(m, 1. - smoothstep(.004, .008, abs(ax - .06 - (p.y - .5) * .25)));
    r = max(r, front * m * .95);
    float joue = tete * smoothstep(.062, .08, ax) * smoothstep(.375, .4, p.y) * (1. - smoothstep(.47, .5, p.y));
    r = max(r, joue * .7 * bande(p.y * 150. + p.z * 60. + flou * 2., .2));
    c = mix(c, clair, tete * .25 + front * .15);
    // clair autour des yeux et du museau
    c = mix(c, creme, tete * step(.29, p.z) * .75 * (1. - smoothstep(.013, .023, length(vec2(ax - .042, (p.y - .468) * .8)))));
    vec3 q = (p - vec3(0., .413, .352)) / vec3(.05, .034, .045);
    r *= 1. - smoothstep(1.25, .9, length(q)) * tete;
    c = mix(c, vec3(.98, .95, .9), smoothstep(1.2, .8, length(q)) * tete);
    c = mix(c, roux * 1.08, tete * smoothstep(.016, .008, ax) * smoothstep(.435, .45, p.y) * smoothstep(.33, .36, p.z));
    // poitrail blanc, ventre et bouts de pattes crème
    vec3 b = (p - vec3(.008, .315, .235)) / vec3(.042, .062, .05);
    float blanc = smoothstep(1.15, .75, length(b) + (flou - .5) * .4);
    r *= 1. - blanc;
    c = mix(c, vec3(.98, .95, .9), blanc);
    c = mix(c, creme, smoothstep(.215, .175, p.y) * smoothstep(.06, .02, ax) * step(-.24, p.z) * (1. - tete) * .85);
    c = mix(c, creme, smoothstep(.05, .03, p.y) * .75);
    c = mix(c, sombre, r);
    return c * (.86 + .28 * poil);
  }`;

const lisse = (t) => t * t * (3 - 2 * t);

// Poses : hauteur du bassin, puis rotations [x, y, z] par os.
const deux = (o) => Object.fromEntries(Object.entries(o).flatMap(([k, [x, y = 0, z = 0]]) => (/^a[vr]\d/.test(k) ? [[k.replace(/(\d)/, 'G$1'), [x, y, z]], [k.replace(/(\d)/, 'D$1'), [x, -y, -z]]] : [[k, [x, y, z]]])));
const POSES = {
  debout: { h: 0.3, ...deux({ q1: [0.5], q2: [0.35], q3: [0.2], q4: [-0.15], q5: [-0.3] }) },
  assis: { h: 0.132, z: -0.04, ...deux({ bassin: [-0.72], dos: [0.02], poitrail: [0.16], cou: [0.3], tete: [0.3], av1: [0.54], av2: [0.02], av3: [0], ar1: [-0.68], ar2: [1.62], ar3: [-1.55], ar4: [1.33], q1: [0.62, 0.7], q2: [0.12, 0.6], q3: [0, 0.6], q4: [0, 0.55], q5: [0, 0.5] }) },
  couche: { h: 0.122, ...deux({ bassin: [0], dos: [0], poitrail: [-0.05], cou: [-0.06], tete: [0.05], av1: [-1.02, 0, 0.08], av2: [-0.46], av3: [1.3], ar1: [-0.95, 0, 0.3], ar2: [1.75], ar3: [-1.55], ar4: [0.75], q1: [-0.62, 0.8], q2: [0.25, 0.75], q3: [0.1, 0.6], q4: [0, 0.5], q5: [0, 0.45] }) },
  dort: { h: 0.115, ...deux({ bassin: [0, -0.35], dos: [0, 0.72], poitrail: [0.08, 0.66], cou: [0.62, 0.62], tete: [0.42, 0.4, 0.22], av1: [-0.9, 0, 0.1], av2: [1.7], av3: [0.2], ar1: [-1, 0, 0.25], ar2: [1.75], ar3: [-1.5], ar4: [0.75], q1: [-0.62, -0.85], q2: [0.2, -0.75], q3: [0.12, -0.6], q4: [0.06, -0.5], q5: [0, -0.45] }) },
};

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
      // un liseré de lumière dans les poils
      .replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * pow(1. - saturate(dot(normal, normalize(vViewPosition))), 3.) * .35 * (ambientLightColor + .15);\n#include <opaque_fragment>');
  };

  const os = {}, racine = new THREE.Group();
  for (const [k, [parent]] of Object.entries(OS)) {
    const b = (os[k] = new THREE.Bone());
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
  const T = new THREE.Group();
  T.position.copy(pos('tete')).negate();
  os.tete.add(T);
  /** Le point de la peau le plus en avant, à cet endroit du visage. */
  const peau = (x, y) => { let z = 0.5; for (let i = 0, d; i < 60 && (d = champ(x, y, z)) > 0.0003; i++) z -= d * 0.7; return z; };
  const std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
  const oreille = (s) => {
    const forme = (w, h, d) => {
      const g = new THREE.ConeGeometry(w, h, 20, 6, true);
      g.scale(1, 1, d).translate(0, h / 2, 0);
      const a = g.attributes.position; // les bords s'arrondissent et la pointe part un peu vers l'arrière
      for (let i = 0; i < a.count; i++) { const y = a.getY(i) / h; a.setX(i, a.getX(i) * (1 + 0.32 * Math.sin(y * Math.PI))); a.setZ(i, a.getZ(i) - y * y * 0.012); }
      g.computeVertexNormals();
      return g;
    };
    const o = new THREE.Group();
    const dos = new THREE.Mesh(forme(0.044, 0.098, 0.42), std('#cf7a2c', { side: THREE.DoubleSide })), creux = new THREE.Mesh(forme(0.035, 0.08, 0.3), std('#eab09a', { side: THREE.DoubleSide }));
    creux.position.set(0, 0.004, 0.0085);
    dos.castShadow = true;
    const duvet = new THREE.Mesh(forme(0.014, 0.05, 0.4), std('#fbeedd'));
    duvet.position.set(-s * 0.014, 0, 0.018);
    o.add(dos, creux, duvet);
    o.position.set(s * 0.057, 0.517, 0.255);
    o.rotation.set(-0.08, s * 0.38, -s * 0.36);
    return o;
  };
  const oreilles = [oreille(1), oreille(-1)];
  const yeux = [1, -1].map((s) => {
    const o = new THREE.Group();
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.0185, 24, 16), std('#a8893f', { roughness: 0.12 }));
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.0142, 20, 14), std('#0b0a0a', { roughness: 0.05 }));
    pup.scale.set(0.8, 1, 0.5);
    pup.position.z = 0.0125;
    const reflet = new THREE.Mesh(new THREE.SphereGeometry(0.0034, 8, 8), new THREE.MeshBasicMaterial({ color: '#fff' }));
    reflet.position.set(0.0045, 0.006, 0.019);
    // paupière : une coquille rousse qui descend
    const paup = new THREE.Mesh(new THREE.SphereGeometry(0.0205, 20, 10, 0, 7, 0, Math.PI / 2), std('#c9782f'));
    o.add(iris, pup, reflet, paup);
    o.scale.set(1.16, 0.98, 0.8);
    o.position.set(s * 0.042, 0.468, peau(s * 0.042, 0.468) - 0.0085);
    o.rotation.set(0, s * 0.42, s * 0.2);
    o.userData.paup = paup;
    return o;
  });
  const truffe = new THREE.Mesh(new THREE.SphereGeometry(0.0105, 16, 12), std('#c4685a', { roughness: 0.45 }));
  truffe.scale.set(1.25, 0.8, 0.7);
  truffe.position.set(0, 0.449, peau(0, 0.449) + 0.001);
  const trait = (a, b, c, r) => new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, b, c), 8, r, 4);
  // la bouche : un trait sous la truffe, puis deux petites babines qui remontent
  const lev = (x, y) => V(x, y, peau(x, y) + 0.0006), brun = std('#7d4334'), bouche = new THREE.Group();
  bouche.add(new THREE.Mesh(trait(lev(0, 0.442), lev(0, 0.437), lev(0, 0.431), 0.0012), brun));
  for (const s of [1, -1]) bouche.add(new THREE.Mesh(trait(lev(0, 0.431), lev(s * 0.01, 0.42), lev(s * 0.021, 0.4275), 0.0012), brun));
  const moustaches = new THREE.Group(), blanc = new THREE.MeshBasicMaterial({ color: '#f4ead9' });
  for (const s of [1, -1]) for (let i = 0; i < 5; i++) moustaches.add(new THREE.Mesh(trait(V(s * 0.03, 0.434 - i * 0.004, peau(0.03, 0.434 - i * 0.004)), V(s * 0.09, 0.45 - i * 0.012, 0.37), V(s * (0.155 - i * 0.006), 0.442 - i * 0.022, 0.33), 0.0008), blanc));
  T.add(...oreilles, ...yeux, truffe, bouche, moustaches);

  /* pose : on glisse de l'une à l'autre */
  const cible = {}, actuel = {};
  for (const k of noms) actuel[k] = V(0, 0, 0), cible[k] = V(0, 0, 0);
  let h = 0.3, dz = 0, pose = 'debout', phase = 0, clin = 2, ferme = 0;
  const regard = V(0, 0, 0);
  /** @param o { pose, vitesse (m/s), lacet et tangage voulus de la tête, sec : sans transition } */
  function animer(t, dt, o) {
    pose = o.pose;
    const p = POSES[pose], marche = Math.min(1, (o.vitesse ?? 0) / 0.25), k = o.sec ? 1 : 1 - Math.exp(-dt * 5.5);
    for (const n of noms) cible[n].set(...(p[n] ?? [0, 0, 0]));
    phase += dt * (3 + (o.vitesse ?? 0) * 13);
    if (pose === 'debout' && marche > 0.02) {
      [['avG', 0], ['arD', 0.35], ['avD', Math.PI], ['arG', Math.PI + 0.35]].forEach(([n, d]) => {
        const s = Math.sin(phase + d), leve = Math.max(0, Math.cos(phase + d));
        cible[n + 1].x += -s * 0.5 * marche;
        cible[n + 2].x += (n[1] === 'v' ? leve * 0.75 : -leve * 0.1 + s * 0.12) * marche;
        cible[n + 3].x += (n[1] === 'v' ? -leve * 0.2 : leve * 0.45) * marche;
      });
      cible.dos.y += Math.sin(phase) * 0.06 * marche;
      cible.bassin.z += Math.sin(phase) * 0.035 * marche;
    }
    const souffle = Math.sin(t * (pose === 'dort' ? 1.5 : 2.4)) * 0.012;
    cible.dos.x += souffle;
    ['q1', 'q2', 'q3', 'q4', 'q5'].forEach((n, i) => { cible[n].y += Math.sin(t * 1.5 - i * 0.65) * (pose === 'dort' ? 0.02 : 0.13); });
    if (pose !== 'dort') {
      regard.x = THREE.MathUtils.damp(regard.x, THREE.MathUtils.clamp(o.tangage ?? 0, -0.45, 0.5), 5, dt);
      regard.y = THREE.MathUtils.damp(regard.y, THREE.MathUtils.clamp(o.lacet ?? 0, -1.1, 1.1), 5, dt);
      cible.tete.x += regard.x * 0.6; cible.tete.y += regard.y * 0.6;
      cible.cou.x += regard.x * 0.4; cible.cou.y += regard.y * 0.4;
    }
    for (const n of noms) { actuel[n].lerp(cible[n], n[0] === 'a' && marche ? Math.min(1, dt * 14) : k); os[n].rotation.set(actuel[n].x, actuel[n].y, actuel[n].z, 'YXZ'); }
    h += (p.h - h) * k;
    dz += ((p.z ?? 0) - dz) * k;
    os.bassin.position.set(0, h + Math.abs(Math.sin(phase)) * 0.008 * marche, OS.bassin[3] + dz);
    // clignements ; content, il plisse les yeux
    clin -= dt;
    if (clin < -0.14) clin = 2 + Math.random() * 4;
    const voulu = pose === 'dort' ? 1 : clin < 0 ? 1 : o.content ? 0.72 : 0.16;
    ferme = o.sec ? voulu : THREE.MathUtils.damp(ferme, voulu, 22, dt);
    for (const y of yeux) y.userData.paup.rotation.x = -1.12 + ferme * 2.3;
    oreilles.forEach((x, i) => { x.rotation.y = (i ? -1 : 1) * (0.38 + 0.25 * Math.max(0, Math.sin(t * 0.7 + i * 2) - 0.93) * 14 * 0.3); });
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
      if (saut.u === 1) { m.position.copy(saut.b); saut = null; }
    } else if (route.length) {
      const b = route[0], dx = b.x - m.position.x, dz = b.z - m.position.z, d = Math.hypot(dx, dz), voulu = Math.atan2(dx, dz);
      const e = Math.atan2(Math.sin(voulu - cap), Math.cos(voulu - cap));
      if (d > 0.05) cap += e * Math.min(1, dt * 7);
      if (d > 0.05 && Math.abs(e) < 0.5 && Math.abs(b.y - m.position.y) > 0.15) { saut = { a: m.position.clone(), b, u: 0 }; route.shift(); }
      else {
        const v = Math.abs(b.y - m.position.y) > 0.15 ? 0 : Math.min(d / Math.max(dt, 1e-3), libre ? 0.8 : 1.35) * Math.max(0, 1 - Math.abs(e));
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
    o.pose = vitesse ? 'debout' : COINS[coin].pose === 'dort' && (content || !libre) ? 'couche' : COINS[coin].pose;
    o.vitesse = vitesse;
    o.lacet = voit ? lacet : 0;
    o.tangage = voit ? -Math.atan2(w.y, Math.hypot(w.x, w.z)) : 0;
    o.content = content > 0;
    milo.animer(t, dt, o);
  }
  return {
    animer, aller, poser,
    /** Pendant la visite, il reste où on l'envoie ; ensuite il reprend ses affaires. */
    suivre(nom) { libre = !nom; if (nom) aller(nom); else attente = 6; },
    caresser() { content = 4; if (coin === 'panier') attente = Math.max(attente, 8); },
  };
}
