// La scène de la page LiftMaster : les plans de la caméra et les étiquettes. Chargée seulement quand on s'en approche.
import * as THREE from 'three';
import { calme } from './theatre.js';
import { filmer } from './regie.js';
import { creerAtelier } from './scene/atelier.js';

const PLANS = {
  tout: { c: [0, 1.3, 0.4], d: [3.1, 4.4, 15], l: 4.75, h: 2.2 },
  pi: { c: [-3.45, 1.28, 1.05], d: [2.7, 1.5, 4.4], l: 1.15, h: 0.8 },
  tele: { c: [0, 2.0, -1], d: [0.9, 1.5, 9], l: 2.2, h: 1.4 },
};

/** `etiquettes` : les éléments à accrocher au serveur et aux trois écrans, dans cet ordre. */
export function monter(canvas, garage, etiquettes, abandon) {
  const v = new THREE.Vector3();
  return filmer(canvas, {
    abandon, plans: PLANS, base: 'tout', creer: creerAtelier(garage, calme),
    chaque(dt, { camera, monde, L, H }) {
      garage.avancer(dt);
      etiquettes.forEach((e, i) => {
        v.copy(monde.reperes[i]).project(camera);
        const demi = e.offsetWidth / 2 + 6; // l'étiquette reste entière dans l'image
        e.style.translate = `${Math.min(L - demi, Math.max(demi, ((v.x + 1) / 2) * L))}px ${Math.max(e.offsetHeight + 6, ((1 - v.y) / 2) * H)}px`;
        e.classList.toggle('dehors', Math.abs(v.x) > 1.05 || v.y > 1.15 || v.y < -1);
      });
    },
  });
}
