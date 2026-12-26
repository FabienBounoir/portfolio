// La scène de la page LiftMaster : les plans de la caméra et les étiquettes. Chargée seulement quand on s'en approche.
import { calme } from './theatre.js';
import { filmer } from './regie.js';
import { creerAtelier } from './scene/atelier.js';

const PLANS = {
  tout: { c: [0, 1.3, 0.4], d: [3.1, 4.4, 15], l: 4.75, h: 2.2 },
  pi: { c: [-3.45, 1.28, 1.05], d: [2.7, 1.5, 4.4], l: 1.15, h: 0.8 },
  tele: { c: [0, 2.0, -1], d: [0.9, 1.5, 9], l: 2.2, h: 1.4 },
};

/** `etiquettes` : les éléments à accrocher au serveur et aux trois écrans, dans cet ordre. */
export const monter = (canvas, garage, etiquettes, abandon) => filmer(canvas, { abandon, etiquettes, plans: PLANS, base: 'tout', creer: creerAtelier(garage, calme), chaque: garage.avancer });
