import './pages.css';
import './oeufs.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const attendre = (s) => new Promise((r) => setTimeout(r, s * 1000));
const VOITURES = ['Clio, 2 pneus avant', 'Golf, géométrie', '208, 4 pneus hiver', 'Yaris, crevaison', 'Kangoo, équilibrage', 'Fiat 500, 4 pneus'];
const ponts = [null, null, null], file = [];
let branche = true, prochaine = 0;

const texte = (el, t) => (el.querySelector('span').textContent = t);
function noter(t) {
  const li = document.createElement('li');
  li.textContent = t;
  $('#journal').prepend(li);
  while ($('#journal').children.length > 5) $('#journal').lastChild.remove();
}

function afficher() {
  // Serveur coupé : les écrans gardent la dernière image reçue.
  $('#serveur').classList.toggle('coupe', !branche);
  texte($('#serveur'), !branche ? 'Débranché' : file.length ? `En marche, ${file.length} en attente : ${file.join(' ; ')}` : 'En marche, personne en attente');
  $('#couper').textContent = branche ? 'Débrancher le serveur' : 'Rebrancher le serveur';
  $('#ajouter').disabled = !branche;
  $$('.pont').forEach((el, i) => {
    el.classList.toggle('pris', !!ponts[i]);
    texte(el, ponts[i] ?? 'Libre');
  });
}

/** Le serveur attribue la file aux ponts libres, dans l'ordre d'arrivée. */
function attribuer() {
  for (let i; file.length && (i = ponts.indexOf(null)) >= 0; ) {
    const v = (ponts[i] = file.shift());
    noter(`${v} : pont ${i + 1}.`);
    travailler(i, 9 + Math.random() * 6);
  }
  afficher();
}
async function travailler(i, reste) {
  while (reste > 0) { await attendre(0.5); if (branche) reste -= 0.5; }
  noter(`Pont ${i + 1} libéré.`);
  ponts[i] = null;
  attribuer();
}

async function vivre(poste, nom, decalage) {
  const mettre = (classe, t) => { poste.className = `poste ${classe}`; texte(poste, t); };
  for (;;) {
    mettre('', 'Connecté');
    while (branche) await attendre(0.2);
    await attendre(decalage);
    for (let n = 1; n <= 5 && !branche; n++) { mettre('perdu', `Connexion perdue, essai ${n} sur 5`); await attendre(0.7); }
    if (!branche) noter(`${nom} : cinq essais ratés, recherche sur le réseau.`);
    while (!branche) { mettre('cherche', 'Cherche le Raspberry Pi sur le réseau'); await attendre(0.3); }
    await attendre(0.6 + decalage);
    if (branche) noter(`${nom} : serveur retrouvé, écran à jour.`);
  }
}

$('#ajouter').onclick = () => {
  file.push(VOITURES[prochaine++ % VOITURES.length]);
  attribuer();
};
$('#couper').onclick = () => {
  branche = !branche;
  noter(branche ? 'Raspberry Pi : démarré, état relu sur le disque.' : 'Raspberry Pi : débranché.');
  afficher();
};

$$('.poste').forEach((p, i) => vivre(p, p.querySelector('strong').textContent, i * 0.35));
file.push(VOITURES[prochaine++], VOITURES[prochaine++]);
attribuer();
