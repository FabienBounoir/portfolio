// La scène de la page LiftMaster : caméra, étiquettes et clics. Chargée seulement quand on s'en approche.
import * as THREE from 'three';
import { calme, creerTheatre } from './theatre.js';
import { creerAtelier } from './scene/atelier.js';

// ce que l'on vise, d'où, et la moitié de largeur et de hauteur qui doit tenir dans l'image
const PLANS = {
  tout: { c: [0, 1.3, 0.4], d: [3.1, 4.4, 15], l: 4.75, h: 2.2 },
  pi: { c: [-3.45, 1.28, 1.05], d: [2.7, 1.5, 4.4], l: 1.15, h: 0.8 },
  tele: { c: [0, 2.0, -1], d: [0.9, 1.5, 9], l: 2.2, h: 1.4 },
};

/** `etiquettes` : les éléments à accrocher au serveur et aux trois écrans, dans cet ordre. */
export async function monter(canvas, garage, etiquettes, abandon) {
  const th = await creerTheatre(canvas, { abandon, tolerance: 0.07, creer: creerAtelier(garage, calme) }), { camera, monde } = th, cadre = canvas.parentElement;
  camera.fov = 20;
  let L = 1, H = 1, plan = 'tout', reste = 0, suite = [];
  const vue = { c: new THREE.Vector3(...PLANS.tout.c), p: null }, but = new THREE.Vector3(), cible = new THREE.Vector3(), v = new THREE.Vector3(), souris = { x: 0, y: 0, sx: 0, sy: 0 };
  /** Montre une suite de plans, chacun pendant quelques secondes, puis revient à la vue d'ensemble. */
  function montrer(...plans) { if (calme) return; suite = plans; reste = 0; }
  const mesurer = () => { L = cadre.clientWidth; H = cadre.clientHeight; th.taille(L, H); };

  th.chaque.push((dt) => {
    garage.avancer(dt);
    if ((reste -= dt) <= 0) [plan, reste] = suite.shift() ?? ['tout', 0];
    const { c, d, l, h } = PLANS[plan], tan = Math.tan((camera.fov * Math.PI) / 360);
    // sur un écran étroit, les bords peuvent dépasser un peu : la scène reste lisible
    const recul = Math.max((camera.aspect < 1.3 ? l * 0.87 : l) / (tan * camera.aspect), h / tan);
    cadre.dataset.plan = plan;
    cible.set(...c);
    but.set(...d).normalize().multiplyScalar(recul).add(cible);
    if (!vue.p || calme) { vue.p = but.clone(); vue.c.copy(cible); }
    const k = 1 - Math.exp(-3.4 * dt);
    vue.p.lerp(but, k);
    vue.c.lerp(cible, k);
    souris.sx += (souris.x - souris.sx) * k;
    souris.sy += (souris.y - souris.sy) * k;
    camera.position.copy(vue.p).add(v.set(souris.sx * recul * 0.16, -souris.sy * recul * 0.07, 0));
    camera.lookAt(vue.c);
    camera.updateMatrixWorld();
    etiquettes.forEach((e, i) => {
      v.copy(monde.reperes[i]).project(camera);
      const demi = e.offsetWidth / 2 + 6; // l'étiquette reste entière dans l'image
      e.style.translate = `${Math.min(L - demi, Math.max(demi, ((v.x + 1) / 2) * L))}px ${Math.max(e.offsetHeight + 6, ((1 - v.y) / 2) * H)}px`;
      e.classList.toggle('dehors', Math.abs(v.x) > 1.05 || v.y > 1.15 || v.y < -1);
    });
  });

  canvas.addEventListener('click', (e) => th.viser(e)?.agir());
  canvas.addEventListener('pointermove', (e) => {
    canvas.style.cursor = th.viser(e) ? 'pointer' : '';
    if (e.pointerType !== 'mouse' || calme) return;
    const r = canvas.getBoundingClientRect();
    souris.x = (e.clientX - r.left) / r.width - 0.5;
    souris.y = (e.clientY - r.top) / r.height - 0.5;
  });
  canvas.addEventListener('pointerleave', () => { souris.x = souris.y = 0; });

  mesurer();
  await th.preparer();
  new ResizeObserver(mesurer).observe(cadre);
  // hors de l'écran, plus rien ne tourne
  let visible = true;
  const cycle = () => (visible && !document.hidden ? th.jouer() : th.pauser());
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; cycle(); }).observe(cadre);
  document.addEventListener('visibilitychange', cycle);
  return { montrer, detruire: () => th.detruire(), th };
}
