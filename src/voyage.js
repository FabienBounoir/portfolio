// L'accueil en 3D : la caméra traverse la scène au fil du défilement. Chargé seulement si la machine s'y prête.
import { creerTheatre } from './theatre.js';

// d'où l'on regarde, ce que l'on vise, combien il fait nuit, où Milo attend. `x` : décalage du sujet, en part de la largeur.
const PLANS = {
  debut: { p: [16.2, 11.9, 19], c: [0, 0.35, -0.6], x: 0.215, milo: 'tapis' },
  tamtrambus: { p: [0, 2.2, 2.9], c: [-1.15, 1.5, -2.2], x: 0.22, nuit: 1, milo: 'tamtrambus' },
  muscouns: { p: [1.85, 2.4, 0.62], c: [1.7, 0.8, -1.2], f: 56, x: 0.23, nuit: 0.55, milo: 'muscouns' },
  liftmaster: { p: [4.7, 2.7, 7.2], c: [1.6, 0.75, 1.3], x: 0.2, nuit: 0, milo: 'liftmaster' },
  autres: { p: [1.7, 2.3, 3.2], c: [-3.2, 1.35, 0.85], x: 0.24, nuit: 0.35, milo: 'projets' },
  contact: { p: [-0.6, 1.25, 4.6], c: [-1.95, 0.62, 2.02], x: 0.2, nuit: 0.7, milo: 'panier' },
};

export async function voyager(canvas, sections, abandon) {
  const th = await creerTheatre(canvas, { abandon });
  const { THREE, camera, monde, etat } = th, jour = etat.nuit;
  const plans = sections.map((s) => { const q = PLANS[s.dataset.plan]; return { ...q, p: new THREE.Vector3(...q.p), c: new THREE.Vector3(...q.c), nuit: q.nuit ?? jour, f: q.f ?? 28 }; });
  const cible = new THREE.Vector3(), pos = new THREE.Vector3(), vue = { u: null, sx: 0, sy: 0 };
  let centres = [], etape = -1;

  function mesurer() {
    th.taille();
    centres = sections.map((s) => s.offsetTop + s.offsetHeight / 2);
  }
  /** Position dans le voyage : 0 au premier plan, 1 au deuxième… avec un temps d'arrêt devant chacun. */
  function avancee() {
    const y = scrollY + innerHeight / 2;
    let i = 0;
    while (i < centres.length - 2 && y > centres[i + 1]) i++;
    const f = THREE.MathUtils.clamp((y - centres[i]) / (centres[i + 1] - centres[i]), 0, 1);
    return i + THREE.MathUtils.smootherstep(f, 0.2, 0.8);
  }
  const souris = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { souris.x = e.clientX / innerWidth - 0.5; souris.y = e.clientY / innerHeight - 0.5; });

  th.chaque.push((dt) => {
    const u = avancee();
    vue.u = vue.u === null ? u : THREE.MathUtils.damp(vue.u, u, 7, dt);
    const i = Math.min(Math.floor(vue.u), plans.length - 2), f = vue.u - i, a = plans[i], b = plans[i + 1];
    cible.lerpVectors(a.c, b.c, f);
    pos.lerpVectors(a.p, b.p, f);
    pos.y += Math.sin(f * Math.PI) * 0.5; // un petit vol entre deux arrêts
    // la souris fait à peine bouger la tête
    vue.sx = THREE.MathUtils.damp(vue.sx, souris.x, 3, dt);
    vue.sy = THREE.MathUtils.damp(vue.sy, souris.y, 3, dt);
    const d = pos.distanceTo(cible);
    camera.position.copy(pos).add(new THREE.Vector3(vue.sx * d * 0.09, -vue.sy * d * 0.06, -vue.sx * d * 0.06));
    camera.fov = a.f + (b.f - a.f) * f;
    camera.setViewOffset(innerWidth, innerHeight, -(a.x + (b.x - a.x) * f) * innerWidth, 0, innerWidth, innerHeight);
    camera.lookAt(cible);
    camera.updateMatrixWorld();
    etat.nuit = a.nuit + (b.nuit - a.nuit) * f;
    const e = Math.round(vue.u);
    if (e !== etape) { etape = e; monde.vie.suivre(e ? plans[e].milo : null); }
  });

  // on peut jouer avec la scène, même ici
  canvas.addEventListener('click', (e) => th.viser(e)?.agir?.());
  canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = th.viser(e) ? 'pointer' : ''; });

  mesurer();
  await th.preparer();
  addEventListener('resize', mesurer);
  const cycle = () => (document.hidden ? th.pauser() : th.jouer());
  document.addEventListener('visibilitychange', cycle);
  cycle();
  return () => { removeEventListener('resize', mesurer); document.removeEventListener('visibilitychange', cycle); th.detruire(); };
}
