// La boîte à outils de la scène : matières peintes en code, formes de base, fusion des pièces fixes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const PI = Math.PI;
export const C = {
  mur: '#efe9de', mur2: '#4f7f98', blanc: '#fbfaf6', noir: '#20242c', gris: '#8e97a3', acier: '#c3cad2', chrome: '#e3e7ea', pierre: '#e6d8bb', terre: '#9a7350',
  bois: '#a86f40', boisClair: '#d9ad76', bleu: '#005ca9', orange: '#ef7d00', anis: '#c8d400', or: '#dcc08a', rouge: '#cf3f34', vert: '#287431', pin: '#4c7f43', cypres: '#335f3c', caoutchouc: '#30343c', peluche: '#8e9196', creme: '#efe2c6',
};
const hasard = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })(); // toujours la même suite : la pièce ne change pas d'une visite à l'autre
export { hasard };

/* ---------- matières : une image par matière, qui sert aussi de relief ---------- */

const PEINTRES = {
  bois(c, n) {
    c.fillStyle = '#eee'; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 170; i++) {
      const y = hasard() * n, a = 2 + hasard() * 5;
      c.strokeStyle = `rgba(90,60,40,${0.05 + hasard() * 0.16})`; c.lineWidth = 0.6 + hasard() * 2.2;
      c.beginPath();
      for (let x = 0; x <= n; x += 16) c.lineTo(x, y + Math.sin((x / n) * 2 * PI) * a);
      c.stroke();
    }
  },
  parquet(c, n) {
    const l = n / 8;
    for (let j = 0; j < 8; j++) for (let i = -1; i < 2; i++) {
      const x = (i + ((j * 0.37) % 1)) * n * 0.75, t = 200 + hasard() * 48;
      c.fillStyle = `rgb(${t},${t * 0.97},${t * 0.92})`; c.fillRect(x, j * l, n * 0.75, l);
      for (let k = 0; k < 12; k++) { c.fillStyle = `rgba(80,45,20,${0.03 + hasard() * 0.09})`; c.fillRect(x, j * l + hasard() * l, n * 0.75, 0.8 + hasard() * 2); }
      c.fillStyle = 'rgba(40,20,8,.75)'; c.fillRect(x, j * l, 2, l); c.fillRect(x, j * l, n * 0.75, 1.6);
    }
  },
  enduit(c, n) {
    c.fillStyle = '#f1f1f1'; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${hasard() > 0.5 ? '255,255,255' : '120,110,100'},${hasard() * 0.035})`; c.beginPath(); c.ellipse(hasard() * n, hasard() * n, 2 + hasard() * 14, 1 + hasard() * 5, hasard() * 3, 0, 7); c.fill(); }
  },
  pierre(c, n) {
    c.fillStyle = '#b3a68d'; c.fillRect(0, 0, n, n);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 5; i++) {
      const w = n / 4, h = n / 8, t = 218 + hasard() * 37;
      c.fillStyle = `rgb(${t},${t * (0.95 + hasard() * 0.04)},${t * (0.86 + hasard() * 0.08)})`;
      c.beginPath(); c.roundRect((i + (j % 2) / 2) * w + 1.5, j * h + 1.5, w - 3, h - 3, 5); c.fill();
    }
    for (let i = 0; i < 1500; i++) { c.fillStyle = `rgba(80,60,40,${hasard() * 0.13})`; c.fillRect(hasard() * n, hasard() * n, 1 + hasard() * 4, 1 + hasard() * 3); }
  },
  gazon(c, n) {
    c.fillStyle = '#d4d8c8'; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 9000; i++) { const g = 120 + hasard() * 135; c.strokeStyle = `rgba(${g},${g},${g * 0.7},.5)`; c.lineWidth = 1.4; const x = hasard() * n, y = hasard() * n; c.beginPath(); c.moveTo(x, y); c.lineTo(x + hasard() * 7 - 3.5, y - 4 - hasard() * 6); c.stroke(); }
  },
  dalles(c, n) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const t = 218 + hasard() * 34; c.fillStyle = `rgb(${t},${t},${t * 0.97})`; c.fillRect((i * n) / 4, (j * n) / 4, n / 4, n / 4); }
    for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(70,65,60,${hasard() * 0.12})`; c.fillRect(hasard() * n, hasard() * n, 2, 2); }
    c.fillStyle = '#8c877e'; for (let i = 0; i < 4; i++) { c.fillRect((i * n) / 4, 0, 3, n); c.fillRect(0, (i * n) / 4, n, 3); }
  },
  gomme(c, n) {
    c.fillStyle = '#cfcfcf'; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 2600; i++) { c.fillStyle = hasard() > 0.93 ? 'rgba(255,235,190,.95)' : `rgba(${hasard() > 0.5 ? 255 : 20},${hasard() > 0.5 ? 255 : 20},40,.13)`; c.fillRect(hasard() * n, hasard() * n, 2 + hasard() * 3, 2 + hasard() * 3); }
    c.fillStyle = '#333'; c.fillRect(0, 0, n, 4); c.fillRect(0, 0, 4, n);
  },
  beton(c, n) {
    c.fillStyle = '#e2e2e0'; c.fillRect(0, 0, n, n);
    for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${hasard() > 0.5 ? '255,255,255' : '70,70,75'},${hasard() * 0.035})`; c.beginPath(); c.arc(hasard() * n, hasard() * n, 4 + hasard() * 40, 0, 7); c.fill(); }
  },
  tissu(c, n) {
    c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, n, n);
    const p = n / 24;
    for (let j = 0; j < 24; j++) for (let i = 0; i < 24; i++) { const t = 205 + hasard() * 50; c.fillStyle = `rgb(${t},${t},${t})`; c.beginPath(); c.ellipse((i + 0.5 + (j % 2) / 2) * p, (j + 0.5) * p, p * 0.52, p * 0.42, 0, 0, 7); c.fill(); }
  },
};
// matière : [mètres par motif, relief, rugosité]
const GRAIN = { bois: [1.1, 0.6, 0.62], parquet: [1.9, 1.4, 0.5], enduit: [1.6, 0.8, 0.95], pierre: [1.15, 3, 0.95], gazon: [1.3, 3, 1], dalles: [1.4, 1.2, 0.8], gomme: [0.9, 1, 0.95], beton: [2, 0.4, 0.75], tissu: [0.2, 1.2, 1] };
const images = {};
function image(nom) {
  if (!images[nom]) {
    const cv = Object.assign(document.createElement('canvas'), { width: 512, height: 512 });
    PEINTRES[nom](cv.getContext('2d'), 512);
    const t = (images[nom] = new THREE.CanvasTexture(cv));
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  }
  return images[nom];
}

const mats = new Map();
export const mat = (c, o = {}) => {
  const k = c + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.72, ...o }));
  return mats.get(k);
};
/** Matière à motif : `mt('bois', C.bois)`. */
export function mt(nom, c) {
  const k = `${nom}/${c}`;
  if (!mats.has(k)) {
    const [m, relief, roughness] = GRAIN[nom], map = image(nom);
    mats.set(k, Object.assign(new THREE.MeshStandardMaterial({ color: c, map, bumpMap: map, bumpScale: relief, roughness }), { userData: { m } }));
  }
  return mats.get(k);
}
export const lueur = (c, i = 1) => mat(c, { emissive: c, emissiveIntensity: i });
export const metal = (c = C.acier, r = 0.28) => mat(c, { metalness: 0.9, roughness: r });
export const laque = (c) => {
  const k = `laque/${c}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 }));
  return mats.get(k);
};

/* ---------- formes ---------- */

export function piece(geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, c.isMaterial ? c : mat(c));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = m.receiveShadow = true;
  return m;
}
/** Boîte aux bords doux, posée sur y (son dessous), centrée en x et z. */
export const boite = (w, h, d, c, x = 0, y = 0, z = 0, r = 0.02) => piece(arrondie(w, h, d, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), c, x, y + h / 2, z);
/** Toutes les boîtes arrondies ont les mêmes normales : on n'en calcule qu'une, et les autres s'en déduisent. */
let modele;
function arrondie(w, h, d, r) {
  modele ??= new RoundedBoxGeometry(2, 2, 2, 2, 0.5); // cœur de 0,5 : chaque sommet vaut ±0,5 + 0,5 × sa normale
  const p = modele.attributes.position.array, n = modele.attributes.normal.array, P = new Float32Array(p.length), c = [w / 2 - r, h / 2 - r, d / 2 - r], g = new THREE.BufferGeometry();
  for (let i = 0; i < p.length; i++) P[i] = Math.sign(p[i]) * c[i % 3] + n[i] * r;
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', modele.attributes.normal);
  g.setAttribute('uv', modele.attributes.uv);
  return g;
}
/** Boîte à arêtes vives : pour les tout petits détails, douze triangles suffisent. */
export const bloc = (w, h, d, c, x = 0, y = 0, z = 0) => piece(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z);
export const tube = (r, h, c, x = 0, y = 0, z = 0, r2 = r, n = 24) => piece(new THREE.CylinderGeometry(r2, r, h, n), c, x, y + h / 2, z);
/** Boule : autant de facettes que sa taille en mérite. Il y en a des centaines, souvent de quelques pixels. */
export const boule = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const n = r < 0.04 ? 8 : r < 0.07 ? 14 : 24, m = piece(new THREE.SphereGeometry(r, n, Math.ceil(n * 0.66)), c, x, y, z); m.scale.set(sx, sy, sz); return m; };
/** Forme tournée autour de y, à partir de son profil [rayon, hauteur]. */
export const tour = (profil, c, x = 0, y = 0, z = 0, n = 36) => piece(new THREE.LatheGeometry(profil.map(([a, b]) => new THREE.Vector2(a, b)), n), c, x, y, z);
export const cable = (pts, r, c, n = 40) => piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, 6), c);
export const profil = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
export const extruder = (s, depth, c, biseau = 0, n = 3) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: !!biseau, bevelSize: biseau, bevelThickness: biseau, bevelSegments: n, curveSegments: 16 }); g.translate(0, 0, -depth / 2); return piece(g, c); };
export function groupe(x = 0, y = 0, z = 0, ...enfants) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (enfants.length) g.add(...enfants);
  return g;
}
export const tourner = (o, x = 0, y = 0, z = 0) => (o.rotation.set(x, y, z), o);
/** Boule de feuilles : une sphère cabossée. */
export function feuillage(r, c, x, y, z, sx = 1, sy = 1, sz = 1) {
  const g = new THREE.SphereGeometry(r, 30, 20), p = g.attributes.position, v = new THREE.Vector3(), d = x * 3 + z * 7;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().multiplyScalar(1 / r);
    v.multiplyScalar(1 + 0.07 * Math.sin(n.x * 9 + d) * Math.sin(n.y * 8 + d) + 0.055 * Math.sin(n.z * 17 + n.x * 13 + d) * Math.sin(n.y * 19));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const m = piece(g, mat(c, { roughness: 1 }), x, y, z);
  m.scale.set(sx, sy, sz);
  return m;
}

/**
 * Fusionne tout ce qui ne bouge pas, une pièce par matière : quelques appels de dessin au lieu de centaines.
 * Les matières à motif le reçoivent à plat sur chaque face, en mètres : pas de dépliage à faire à la main.
 * Tout est écrit d'un coup dans les tableaux finaux : passer par des copies de géométries prenait cinq fois plus de temps.
 */
export function figer(g) {
  g.updateMatrixWorld(true);
  const lots = new Map(), nm = new THREE.Matrix3();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const lot = lots.get(o.material) ?? { n: 0, pieces: [] };
    lot.n += (o.geometry.index ?? o.geometry.attributes.position).count;
    lot.pieces.push(o);
    lots.set(o.material, lot);
  });
  const out = new THREE.Group();
  for (const [mat, { n, pieces }] of lots) {
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), motif = mat.userData.m;
    let k = 0;
    for (const o of pieces) {
      const { position: { array: p }, normal: { array: q }, uv } = o.geometry.attributes, idx = o.geometry.index?.array, m = o.matrixWorld.elements, r = nm.getNormalMatrix(o.matrixWorld).elements;
      for (let i = 0, fin = idx ? idx.length : p.length / 3; i < fin; i++, k++) {
        const v = idx ? idx[i] : i, x = p[3 * v], y = p[3 * v + 1], z = p[3 * v + 2], a = q[3 * v], b = q[3 * v + 1], c = q[3 * v + 2];
        const X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14];
        let A = r[0] * a + r[3] * b + r[6] * c, B = r[1] * a + r[4] * b + r[7] * c, C = r[2] * a + r[5] * b + r[8] * c;
        const l = Math.sqrt(A * A + B * B + C * C) || 1;
        P[3 * k] = X; P[3 * k + 1] = Y; P[3 * k + 2] = Z;
        N[3 * k] = A /= l; N[3 * k + 1] = B /= l; N[3 * k + 2] = C /= l;
        if (motif) {
          A = Math.abs(N[3 * k]); B = Math.abs(N[3 * k + 1]); C = Math.abs(N[3 * k + 2]);
          U[2 * k] = (A > B && A > C ? Z : X) / motif;
          U[2 * k + 1] = (B >= A && B >= C ? Z : Y) / motif;
        } else if (uv) { U[2 * k] = uv.array[2 * v]; U[2 * k + 1] = uv.array[2 * v + 1]; }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    const f = new THREE.Mesh(geo, mat);
    f.castShadow = !mat.transparent;
    f.receiveShadow = true;
    out.add(f);
  }
  return out;
}
/** Même chose pour un objet mobile : il garde sa place et son orientation. */
export function figerSurPlace(g) {
  const p = g.position.clone(), r = g.rotation.clone();
  g.position.set(0, 0, 0);
  g.rotation.set(0, 0, 0);
  const f = figer(g);
  f.position.copy(p);
  f.rotation.copy(r);
  return f;
}

/** Rend la main au navigateur, pour que la page réponde pendant la construction. */
export const souffler = () => new Promise((r) => setTimeout(r));

/** Ombre douce posée au sol : elle ancre les meubles, même sans occlusion ambiante. */
const flou = (() => { let t; return () => {
  if (t) return t;
  const cv = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.45, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  return (t = new THREE.CanvasTexture(cv));
}; })();
export function ombre(w, d, x, z, y = 0.012, force = 0.42, ry = 0) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: flou(), color: '#1a1020', transparent: true, opacity: force, depthWrite: false, toneMapped: false }));
  m.rotation.set(-PI / 2, 0, ry);
  m.position.set(x, y, z);
  m.renderOrder = 1;
  return m;
}

/** Écran allumé dont l'image est un canvas. `peindre(ctx, L, H, dt, t)` est rappelé à `hz` images par seconde. */
export function ecran(w, h, px, hz, peindre, options = {}) {
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = Math.round((px * h) / w);
  const ctx = cv.getContext('2d'), map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, ...options }));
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
export const affiche = (w, h, px, peindre, options) => { const e = ecran(w, h, px, 1, peindre, options); e.userData.anime(0, 0, 0); return e; };
export const police = (px, poids = 700) => `${poids} ${px}px "Overpass Variable", sans-serif`;
