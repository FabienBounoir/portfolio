// La caméra des scènes de pages : des plans qu'on enchaîne, un léger suivi de la souris, les clics, et l'arrêt hors de l'écran.
import * as THREE from 'three';
import { calme, creerTheatre } from './theatre.js';

/**
 * `plans` : { nom: { c: ce que l'on vise, d: d'où, l et h: la moitié de largeur et de hauteur qui doit tenir dans l'image } }.
 * `chaque(dt, monde)` est appelé à chaque image, avant de placer la caméra.
 * `etiquettes` : des éléments de la page, accrochés aux points `monde.reperes`, dans le même ordre.
 */
export async function filmer(canvas, { creer, plans, base, abandon, etiquettes = [], chaque = () => {} }) {
  const th = await creerTheatre(canvas, { abandon, tolerance: 0.07, creer }), { camera, monde } = th, cadre = canvas.parentElement;
  camera.fov = 20;
  const heure = th.etat.nuit ? 'nocturne' : 'diurne';
  cadre.classList.add(heure); // le ciel suit l'heure de la scène, pas le thème de la page
  let L = 1, H = 1, plan = base, reste = 0, suite = [];
  const vue = { c: new THREE.Vector3(...plans[base].c), p: null }, but = new THREE.Vector3(), cible = new THREE.Vector3(), v = new THREE.Vector3(), souris = { x: 0, y: 0, sx: 0, sy: 0 };
  const mesurer = () => { L = cadre.clientWidth; H = cadre.clientHeight; th.taille(L, H); };

  th.chaque.push((dt) => {
    chaque(dt, monde);
    if ((reste -= dt) <= 0) [plan, reste] = suite.shift() ?? [base, 0];
    const { c, d, l, h } = plans[plan], tan = Math.tan((camera.fov * Math.PI) / 360);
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
      e.style.translate = `${Math.min(L - demi, Math.max(demi, ((v.x + 1) / 2) * L))}px ${Math.min(H - 6, Math.max(e.offsetHeight + 6, ((1 - v.y) / 2) * H))}px`;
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
  let visible = true;
  const cycle = () => (visible && !document.hidden ? th.jouer() : th.pauser());
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; cycle(); }).observe(cadre);
  document.addEventListener('visibilitychange', cycle);
  return {
    monde,
    /** Montre une suite de plans [nom, secondes], puis revient au plan de base. */
    montrer(...p) { if (!calme) { suite = p; reste = 0; } },
    /** Change de plan de base : la caméra s'y rend. */
    aller(nom) { base = nom; suite = []; reste = 0; },
    detruire() { visible = false; cadre.classList.remove(heure); document.removeEventListener('visibilitychange', cycle); th.detruire(); },
  };
}
