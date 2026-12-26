// Les secrets du site : le carnet, les petits bruits, et Milo qui traverse la page.
import './oeufs.css';

export const SECRETS = {
  milo: ['Grattouilles', 'Trois caresses, et Milo ronronne.', 'Le propriétaire des lieux aime qu’on insiste.'],
  mot: ['Appelé par son nom', 'Milo a traversé la page.', 'Tape son nom au clavier, ou trouve sa patte.'],
  litiere: ['Rapport de litière', 'Milo y est passé. La maison est déjà prévenue.', 'Chez moi, même ça, c’est connecté.'],
  barre: ['La barre qui plie', 'Assez de disques, et voilà le logo de Muscouns.', 'Charge la barre. Encore.'],
  pi: ['Qui a débranché le Pi ?', 'L’écran a retrouvé le serveur tout seul. C’est tout LiftMaster.', 'Sous la télé de l’atelier, il y a une petite carte verte.'],
  tram: ['Ding ding', 'Le wattman te salue.', 'Un tram, ça a une cloche.'],
  panneau: ['Milo Express', 'Prochain passage : quand il en aura envie.', 'À la station, le panneau en dit parfois trop.'],
  robot: ['Bip', 'Bouns’Bot est en ligne depuis 2021.', 'Une petite tête rouge, sur une étagère.'],
  ventilateur: ['Coup de vent', 'Milo dort toujours juste devant.', 'Il fait chaud, à Montpellier.'],
  lampe: ['Lumière', 'Le meilleur code s’écrit le soir.', 'Vert anis, sur le bureau.'],
};
const CLE = 'secrets', noms = Object.keys(SECRETS);
let trouves = [];
/** Relit le carnet : un autre onglet a pu y ajouter des secrets. */
function relire() { try { trouves = [...new Set([...trouves, ...JSON.parse(localStorage.getItem(CLE) ?? '[]')])].filter((n) => noms.includes(n)); } catch { /* stockage bloqué : le carnet ne dure que la visite */ } }
relire();
export const complet = () => trouves.length === noms.length;
let fete = () => {};
export const quandComplet = (f) => { fete = f; };

const bouton = Object.assign(document.createElement('button'), { className: 'carnet-bouton', type: 'button' });
const bulle = Object.assign(document.createElement('p'), { className: 'bulle', role: 'status' });
const boite = document.createElement('dialog');
boite.className = 'carnet';
boite.setAttribute('aria-labelledby', 'carnet-titre');
document.body.append(bouton, bulle, boite);
const el = (t, texte, c) => Object.assign(document.createElement(t), { textContent: texte, className: c ?? '' });
function peindre() {
  bouton.textContent = `Secrets ${trouves.length}/${noms.length}`;
  bouton.hidden = !trouves.length && !document.body.classList.contains('bureau');
  const liste = document.createElement('ul');
  for (const n of noms) {
    const [titre, dit, indice] = SECRETS[n], ok = trouves.includes(n), li = document.createElement('li');
    li.className = ok ? 'ok' : '';
    li.append(el('strong', ok ? titre : 'Pas encore trouvé'), el('span', ok ? dit : indice));
    liste.append(li);
  }
  const h = el('h2', 'Carnet de secrets'), f = el('button', 'Fermer', 'bouton clair');
  h.id = 'carnet-titre';
  f.onclick = () => boite.close();
  boite.replaceChildren(h, el('p', complet() ? 'Tout est trouvé. Va voir le bureau 3D : une rame est devenue dorée, et Milo est couronné.' : 'La plupart se cachent dans le bureau 3D.'), liste, f);
}
bouton.onclick = () => { relire(); peindre(); boite.showModal(); };
boite.onclick = (e) => e.target === boite && boite.close();

let minuteur;
export function trouver(nom) {
  relire();
  const neuf = !trouves.includes(nom);
  if (neuf) {
    trouves.push(nom);
    try { localStorage.setItem(CLE, JSON.stringify(trouves)); } catch { /* idem */ }
    peindre();
    if (complet()) fete();
  }
  bulle.replaceChildren(el('strong', SECRETS[nom][0]), ` ${SECRETS[nom][1]}`);
  bulle.classList.add('vue');
  clearTimeout(minuteur);
  minuteur = setTimeout(() => bulle.classList.remove('vue'), 4500);
}

/* ---------- bruits : synthétisés (sauf la cloche du tram), et seulement après un clic ---------- */

let audio;
function jouer(f) {
  try { audio ??= new AudioContext(); audio.resume(); f(audio, audio.currentTime); } catch { /* pas de son : tant pis */ }
}
function note(a, t, hz, duree, volume, type = 'sine') {
  const o = new OscillatorNode(a, { frequency: hz, type }), g = new GainNode(a, { gain: 0 });
  g.gain.linearRampToValueAtTime(volume, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + duree);
}
function bruit(a, t, duree, hz, forme) {
  const n = a.sampleRate * duree, b = new AudioBuffer({ length: n, sampleRate: a.sampleRate }), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * forme(i / a.sampleRate, duree);
  const s = new AudioBufferSourceNode(a, { buffer: b });
  s.connect(new BiquadFilterNode(a, { type: 'lowpass', frequency: hz })).connect(a.destination);
  s.start(t);
}
export const son = {
  // la vraie cloche : celle des notifications de TamTramBus
  cloche: () => { const c = new Audio(`${import.meta.env.BASE_URL}son/cloche-tram.m4a`); c.volume = 0.6; c.play().catch(() => {}); },
  clic: () => jouer((a, t) => note(a, t, 880, 0.06, 0.04, 'triangle')),
  bip: () => jouer((a, t) => [660, 990, 1320].forEach((h, i) => note(a, t + i * 0.09, h, 0.1, 0.03, 'square'))),
  fer: () => jouer((a, t) => { note(a, t, 410, 0.35, 0.05, 'triangle'); note(a, t, 1130, 0.25, 0.03); }),
  souffle: () => jouer((a, t) => bruit(a, t, 3, 700, (x, d) => 0.12 * Math.sin((x / d) * Math.PI))),
  ronron: () => { navigator.vibrate?.([30, 25, 30, 25, 30, 25, 30, 25, 30]); jouer((a, t) => bruit(a, t, 2.4, 190, (x, d) => 0.55 * Math.max(0, Math.sin(x * 2 * Math.PI * 24)) * Math.sin((x / d) * Math.PI))); },
};

/* ---------- « milo » au clavier, ou sa patte en bas de page : il traverse l'écran ---------- */

let passe = false;
/** La planche est faite par outils/marche.html : 24 images de marche, 16 où il s'assoit et te regarde, une où il cligne. */
export async function traverser() {
  if (passe) return;
  passe = true;
  const planche = Object.assign(new Image(), { src: `${import.meta.env.BASE_URL}img/milo-marche.webp` }), c = Object.assign(document.createElement('div'), { className: 'traverse' });
  c.setAttribute('aria-hidden', 'true');
  c.style.backgroundImage = `url(${planche.src})`;
  await planche.decode().catch(() => {});
  document.body.append(c);
  // chaque image avance d'exactement un vingt-quatrième de foulée : les pattes ne glissent pas
  const L = c.offsetWidth, pas = (0.2562 * L) / 24, n = (l, f) => Array.from({ length: l }, (_, i) => f(i));
  const milieu = 24 * Math.max(1, Math.round((innerWidth / 2 + L * 0.35) / (24 * pas))), fin = Math.ceil((innerWidth + L) / pas) - milieu, assis = n(32, (i) => [24 + (i >> 1), milieu]);
  const film = [...n(milieu, (i) => [i % 24, i]), ...assis, ...n(45, () => [39, milieu]), ...n(7, () => [40, milieu]), ...n(28, () => [39, milieu]), ...assis.toReversed(), ...n(fin, (i) => [i % 24, milieu + i])];
  const montrer = ([image, x]) => { c.style.backgroundPosition = `${((image % 8) / 7) * 100}% ${(Math.floor(image / 8) / 5) * 100}%`; c.style.transform = `translateX(${x * pas - L}px)`; };
  const partir = () => { c.remove(); passe = false; trouver('mot'); }; // après son passage : la bulle lui cacherait la tête sur téléphone
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { montrer([39, milieu]); setTimeout(partir, 4000); return; }
  let debut;
  requestAnimationFrame(function suite(t) {
    const image = film[Math.floor((t - (debut ??= t)) / 21)];
    if (!image) { partir(); return; }
    montrer(image);
    requestAnimationFrame(suite);
  });
}
let tape = '';
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1 || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  tape = (tape + e.key.toLowerCase()).slice(-4);
  if (tape === 'milo') traverser();
});
for (const b of document.querySelectorAll('.patte, #appeler')) b.addEventListener('click', traverser);
peindre();
console.log('%cMiaou.', 'font-size:28px;font-weight:800;color:#c9782f', '\nTu lis la console, on va bien s’entendre. Le code : https://github.com/FabienBounoir/portfolio\nPsst : tape « milo » dans la page.');
