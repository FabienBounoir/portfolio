// Le néon « bouns » : un seul tube par lettre, et le « o » a des oreilles de chat.
import * as THREE from 'three';
import { cable, ecran, extruder, groupe, metal, tube } from './outils.js';

const { PI, cos, sin } = Math;
const arc = (x, y, r, a, b, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [x + r * cos(t), y + r * sin(t)]; });
// en unités d'une lettre : 1 = hauteur du « o »
const oreille = (s) => { const c = PI / 2 - s * 1.12, d = PI / 2 - s * 0.38, x = 1.86; return [[x + 0.5 * cos(c), 0.5 + 0.5 * sin(c)], [x + s * 0.485, 1.17], [x + s * 0.46, 1.23], [x + s * 0.4, 1.21], [x + 0.5 * cos(d), 0.5 + 0.5 * sin(d)]]; };
const TRAITS = [
  [[0, 1.62], [0, 1.2], [0, 0.8], ...arc(0.5, 0.5, 0.5, PI, 3 * PI, 40)],
  arc(1.86, 0.5, 0.5, 0, 2 * PI, 40), oreille(-1), oreille(1),
  [[2.72, 1], [2.72, 0.7], ...arc(3.14, 0.42, 0.42, PI, 2 * PI), [3.56, 0.7], [3.56, 1]],
  [[3.92, 0], [3.92, 0.3], ...arc(4.34, 0.58, 0.42, PI, 0), [4.76, 0.3], [4.76, 0]],
  [...arc(5.42, 0.745, 0.255, 0.5, 1.5 * PI), ...arc(5.42, 0.235, 0.255, PI / 2, -PI + 0.5).slice(1)],
];
const L = 5.68, H = 1.62, E = 0.2; // largeur et hauteur du mot, taille d'une lettre en mètres

export function neon() {
  const l = 1.42, h = 0.5, place = ([x, y]) => [(x - L / 2) * E, (y - H / 2 + 0.02) * E];
  // le tube : blanc chaud au cœur, ambre sur les bords
  const verre = new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 n, v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n, v; void main() { float f = pow(max(dot(normalize(n), normalize(v)), 0.), 1.4); gl_FragColor = vec4(mix(vec3(1., .3, .02), vec3(1., .74, .33), f), 1.);\n#include <colorspace_fragment>\n}',
  });
  // le panneau reçoit la lueur, dessinée le long du même tracé
  const fond = ecran(l, h, 1024, 1, (c, W, Y) => {
    c.clearRect(0, 0, W, Y);
    c.lineCap = c.lineJoin = 'round';
    const k = W / l;
    for (const [flou, large, teinte] of [[74, 26, '#ff7a1a'], [60, 20, '#ff7a1a'], [24, 14, '#ffa53a']]) for (const t of TRAITS) {
      c.shadowColor = '#ff8a1f'; c.shadowBlur = flou; c.lineWidth = large; c.strokeStyle = teinte; c.beginPath();
      for (const p of t) { const [x, y] = place(p); c.lineTo(W / 2 + x * k, Y / 2 - y * k); }
      c.stroke();
    }
  }, { transparent: true, toneMapped: false });
  fond.userData.anime(0, 0, 0);
  fond.position.z = 0.041;
  const s = new THREE.Shape(), a = l / 2 - h / 2; // un panneau en forme de gélule
  s.absarc(a, 0, h / 2, -PI / 2, PI / 2).absarc(-a, 0, h / 2, PI / 2, 1.5 * PI);
  const plaque = extruder(s, 0.02, '#141d38', 0.006);
  plaque.position.z = 0.02;
  const g = groupe(0, 0, 0, plaque, fond);
  for (const t of TRAITS) {
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t.map((p) => new THREE.Vector3(...place(p), 0.062)), false, 'centripetal'), t.length > 10 ? 90 : 24, 0.0125, 10), verre);
    g.add(m);
    for (const p of [t[0], t.at(-1)]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 10, 8), verre); b.position.set(...place(p), 0.062); g.add(b); }
  }
  for (const x of [-1, 1]) { const v = groupe(x * (l / 2 - 0.045), 0, 0.034, tube(0.012, 0.01, metal())); v.rotation.x = PI / 2; g.add(v); }
  g.add(cable([[l / 2 - 0.3, -h / 2 + 0.01, 0.012], [l / 2 - 0.29, -h / 2 - 0.12, 0.012], [l / 2 - 0.33, -h / 2 - 0.3, 0.012], [l / 2 - 0.32, -h / 2 - 0.6, 0.012]], 0.006, '#20242c'));
  return g;
}
