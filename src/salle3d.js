// La scène de la page Muscouns : un plan de caméra par exercice, et la montre de près à la fin.
import { calme } from './theatre.js';
import { filmer } from './regie.js';
import { creerSalle, POSTES } from './scene/salle.js';

const CADRES = { curl: { c: [0.42, 1.0, 0], d: [0.25, 0.32, 5], l: 1.8, h: 1.06 }, developpe: { c: [0.3, 0.82, 0], d: [0.1, 1.5, 5], l: 1.95, h: 1.0 }, presse: { c: [0.42, 0.88, 0], d: [0.35, 0.8, 5], l: 2.1, h: 1.05 } };
const PLANS = {};
for (const [nom, { x, montre = 1.42 }] of Object.entries(POSTES)) {
  const p = CADRES[nom];
  PLANS[nom] = { ...p, c: [p.c[0] + x, p.c[1], p.c[2]] };
  PLANS[`${nom}-montre`] = { c: [x + montre - 0.3, 1.12, 0.2], d: [0.1, 0.25, 5], l: 0.95, h: 0.56 };
}

export async function monter(canvas, options, abandon) {
  const film = await filmer(canvas, { abandon, plans: PLANS, base: 'curl', creer: creerSalle({ ...options, immobile: calme }) }), { monde } = film;
  return {
    detruire: film.detruire,
    /** Rejoint le poste ; la promesse est tenue quand le mannequin est prêt. */
    approcher(exercice, voulu) { film.aller(exercice); return new Promise((r) => setTimeout(r, monde.approcher(exercice, voulu) * 1000)); },
    choisir(exercice) { film.aller(exercice); monde.choisir(exercice); },
    suivre: monde.suivre,
    finir(reps) { monde.finir(reps); film.montrer([`${monde.etat.vers}-montre`, 3.2]); },
  };
}
