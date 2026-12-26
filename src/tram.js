// « Où est vraiment le tram ? » : la page lit la simulation, la scène 3D aussi.
import { son } from './oeufs.js';
import { creerLigne, SILENCE } from './ligne.js';
import { allumer } from './veille.js';

const $ = (s) => document.querySelector(s), ACCELERE = 15, calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sim = creerLigne(), suivi = { sim, ligne: '1', avancer: (dt) => sim.avancer(dt * ACCELERE) }, etiquettes = ['#recu', '#reel', '#carte'].map($);
let scene = null, visible = false;

const ecrire = (el, t) => { if (el.textContent !== t) el.textContent = t; };
const metres = (a) => { const m = Math.round(Math.abs(a) / 10) * 10; return m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${m} m`; };
function afficher() {
  const { recu, reel, carte, coupe, bilan, t } = sim, age = t - recu.ts, muet = age >= SILENCE, e = carte.u - reel.u;
  const [a, b, c] = etiquettes.map((x) => x.querySelector('span'));
  ecrire(a, `${metres(recu.u - reel.u)} de retard`);
  ecrire(b, reel.quai ? 'En station' : reel.v < 0.5 ? 'Au feu' : 'En route');
  ecrire(c, muet ? 'À l’arrêt, sans nouvelle' : Math.abs(e) < 15 ? 'Pile dessus' : `${metres(e)} ${e > 0 ? 'd’avance' : 'de retard'}`);
  etiquettes[0].dataset.etat = coupe ? 'perdu' : 'recu';
  etiquettes[2].dataset.etat = muet ? 'perdu' : 'carte';
  const minutes = `${Math.floor(age / 60)} min ${String(Math.floor(age % 60)).padStart(2, '0')}`;
  ecrire($('#etat'), muet ? 'Plus de 4 minutes sans nouvelle : la carte arrête d’inventer.' : coupe ? `Aucune nouvelle depuis ${minutes}. La carte avance encore, à l’allure habituelle.` : `Dernier relevé mesuré il y a ${minutes}.`);
  if (bilan.s > 180) ecrire($('#moyenne'), `Écart moyen depuis le début : ${metres(bilan.recu / bilan.s)} pour la position reçue, ${metres(bilan.carte / bilan.s)} pour la carte.`);
}

$('#couper-donnees').onclick = (ev) => {
  son.clic?.();
  sim.basculer();
  ev.target.textContent = sim.coupe ? 'Rétablir les données' : 'Couper les données';
  afficher();
  $('#annonce').textContent = sim.coupe ? 'Données coupées : la carte continue seule pendant 4 minutes.' : 'Données rétablies : la carte se recale au prochain relevé.';
};
document.querySelectorAll('[name=ligne]').forEach((r) => (r.onchange = () => { suivi.ligne = r.value; }));

// Sans 3D, c'est cette horloge qui avance ; avec, c'est chaque image. Animations réduites : une minute d'un coup, toutes les 4 secondes.
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe($('#ligne'));
setInterval(() => { if (!scene && !calme && visible) suivi.avancer(0.2); afficher(); }, 200);
if (calme) setInterval(() => { if (visible) sim.avancer(60); }, 4000);
afficher();

allumer($('#ligne'), async (canvas, eteindre) => (await import('./ligne3d.js')).monter(canvas, suivi, etiquettes, eteindre), (s) => {
  scene = s;
  if (!s) for (const e of etiquettes) e.style.translate = '';
});
