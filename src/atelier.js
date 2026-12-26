import './pages.css';
import { son } from './oeufs.js';
import { creerGarage } from './garage.js';
import { allumer } from './veille.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const journal = $('#journal'), cadre = $('#garage'), serveur = $('#serveur'), postes = $$('.poste'), ponts = $$('.pont');
let geste = -1e9, scene = null, vide = 0;

const garage = creerGarage({
  noter(t) {
    // le lecteur d'écran n'annonce que les suites d'un geste, pas la vie normale de l'atelier
    journal.ariaLive = performance.now() - geste < 20000 ? 'polite' : 'off';
    journal.prepend(Object.assign(document.createElement('li'), { textContent: t }));
    while (journal.children.length > 5) journal.lastChild.remove();
  },
});

const ecrire = (el, classe, t) => { if (el.dataset.etat !== classe) { el.dataset.etat = classe; } const s = el.querySelector('span'); if (s.textContent !== t) s.textContent = t; };
function afficher() {
  const n = garage.file().length, { serveur: s } = garage;
  ecrire(serveur, s, s === 'coupe' ? 'Débranché' : s === 'demarre' ? 'Redémarre' : n ? `En marche, ${n} en attente` : 'En marche');
  garage.postes.forEach((p, i) => ecrire(postes[i], p.etat, { ok: 'Connecté', perdu: `Connexion perdue, essai ${p.essai} sur 5`, cherche: 'Cherche le Raspberry Pi' }[p.etat]));
  garage.ponts.forEach((v, i) => ecrire(ponts[i], v ? 'pris' : 'libre', v ? `${v.nom}, ${v.travail.toLowerCase()}` : 'Libre'));
  const bouton = $('#debrancher'), t = s === 'coupe' ? 'Rebrancher le serveur' : 'Débrancher le serveur';
  if (bouton.textContent !== t) bouton.textContent = t;
  $('#ajouter').disabled = s !== 'marche' || garage.complet();
}

const basculer = garage.basculer;
garage.basculer = () => { // le bouton et le Raspberry Pi de la scène passent tous les deux par ici
  geste = performance.now();
  basculer();
  scene?.montrer(...(garage.serveur === 'coupe' ? [['pi', 2.4], ['tele', 4.6]] : [['pi', 2.2], ['tele', 2.6]]));
  afficher();
};
$('#debrancher').onclick = () => { son.clic?.(); garage.basculer(); };
$('#ajouter').onclick = () => { geste = performance.now(); garage.ajouter(); afficher(); };

// Sans 3D, c'est cette horloge qui fait vivre le garage ; avec, c'est chaque image de la scène.
setInterval(() => {
  if (!scene) garage.avancer(0.1);
  // le garage ne reste jamais vide longtemps
  vide = garage.serveur === 'marche' && garage.voitures.length < 4 ? vide + 0.1 : 0;
  if (vide > 3) { vide = 0; garage.ajouter(); }
  afficher();
}, 100);
afficher();

// La scène remplace le schéma si la machine sait faire de la 3D ; ses textes deviennent des étiquettes.
const etiquettes = [serveur, ...postes];
allumer(cadre, async (canvas, eteindre) => (await import('./garage3d.js')).monter(canvas, garage, etiquettes, eteindre), (s) => {
  scene = s;
  if (!s) for (const e of etiquettes) e.style.translate = '';
});
