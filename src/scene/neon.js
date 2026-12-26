// Le néon « bouns » : une écriture à la main, d'un seul geste, et le « s » qui revient souligner le mot.
import * as THREE from 'three';
import { cable, ecran, groupe, metal, tube, PI } from './outils.js';

// tracé en béziers ; chaque M commence un tube, là où la plume rebrousse chemin
const TRACE = 'M 10 285 C 70 262 128 176 136 112 C 141 62 104 56 96 104 C 88 156 80 214 84 256 C 88 296 112 306 134 296 C 168 280 172 226 150 208 M 150 208 C 168 226 196 222 218 212 M 254 206 C 216 192 188 226 190 260 C 193 302 236 308 258 280 C 278 252 276 212 254 206 M 254 206 C 280 226 304 220 322 204 M 322 204 C 308 240 300 272 312 290 C 332 316 372 262 384 204 M 384 204 C 372 240 364 272 376 290 C 392 310 420 276 432 242 C 440 216 446 202 454 206 C 466 212 452 262 446 298 M 446 298 C 456 252 484 200 508 206 C 530 212 508 258 510 280 C 514 308 542 292 558 266 C 574 240 588 214 596 192 M 596 192 C 594 230 636 246 630 278 C 622 322 540 336 420 334 C 280 332 150 336 60 366';
const L = 1.3, H = 0.72, E = 0.00172, R = 0.0125, Z = 0.05;
const point = (x, y) => new THREE.Vector3((x - (y - 210) * 0.21 - 320) * E, (210 - y) * E, 0);
const TUBES = TRACE.split('M').slice(1).map((d) => {
  const n = d.match(/-?\d+/g).map(Number), p = [], c = new THREE.CurvePath();
  for (let i = 0; i < n.length; i += 2) p.push(point(n[i], n[i + 1]));
  for (let i = 0; i + 3 < p.length; i += 3) c.add(new THREE.CubicBezierCurve3(p[i], p[i + 1], p[i + 2], p[i + 3]));
  return c;
});

export function neon() {
  // le tube : presque blanc au cœur, orange sur les bords
  const verre = new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 n, v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n, v; void main() { float f = pow(max(dot(normalize(n), normalize(v)), 0.), 2.2); gl_FragColor = vec4(mix(vec3(1., .13, .01), vec3(1., .78, .42), f), 1.);\n#include <colorspace_fragment>\n}',
  });
  const halo = ecran(L, H, 1024, 1, (c, W, Y) => {
    c.clearRect(0, 0, W, Y);
    c.lineCap = c.lineJoin = 'round';
    for (const [flou, large, teinte, a] of [[70, 34, '#ff5a12', 0.55], [30, 20, '#ff6a1c', 0.6], [10, 15, '#ff7a28', 0.7]]) {
      c.filter = `blur(${flou * 0.45}px)`; c.globalAlpha = a; c.lineWidth = large; c.strokeStyle = teinte; c.beginPath();
      for (const t of TUBES) t.getSpacedPoints(60).forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](W / 2 + (p.x * W) / L, Y / 2 - (p.y * W) / L));
      c.stroke();
    }
  }, { transparent: true, toneMapped: false, depthWrite: false });
  halo.userData.anime(0, 0, 0);
  halo.position.z = 0.006;
  const g = groupe(0, 0, 0, halo), bille = new THREE.SphereGeometry(R, 12, 8);
  for (const t of TUBES) {
    const m = groupe(0, 0, Z, new THREE.Mesh(new THREE.TubeGeometry(t, t.curves.length * 28, R, 10), verre));
    for (const u of [0, 1]) { const b = new THREE.Mesh(bille, verre); b.position.copy(t.getPoint(u)); m.add(b); }
    g.add(m);
  }
  // les petites fixations qui le tiennent au mur, et son fil
  for (const [i, u] of [[0, 0.03], [0, 0.42], [2, 0.5], [4, 0.45], [6, 0.62], [7, 0.12], [7, 0.62]]) { const p = TUBES[i].getPoint(u), v = groupe(p.x, p.y, 0, tube(0.006, Z, metal('#e9e4da', 0.4))); v.rotation.x = PI / 2; g.add(v); }
  const f = TUBES[7].getPoint(1);
  g.add(cable([[f.x, f.y, Z], [f.x - 0.02, f.y - 0.03, 0.02], [f.x + 0.02, f.y - 0.16, 0.012], [f.x + 0.05, f.y - 0.42, 0.012]], 0.005, '#17130f'));
  return g;
}
