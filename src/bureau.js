import './bureau.css';
import { calme, creerTheatre } from './theatre.js';
import { LIEUX } from './scene/index.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const $ = (s) => document.querySelector(s);
const panneau = $('#panneau'), contenu = $('#contenu'), canvas = $('canvas');

const th = await creerTheatre(canvas).catch((e) => {
  document.body.classList.add('sans3d'); // la page affiche alors ses liens vers la version simple
  throw e;
});
const { THREE, camera, monde, etat } = th;
const controles = new OrbitControls(camera, canvas);
Object.assign(controles, { enableDamping: true, enablePan: false, minAzimuthAngle: -0.12, maxAzimuthAngle: Math.PI * 0.47, minPolarAngle: 0.45, maxPolarAngle: 1.44 });

const ACCUEIL = { c: new THREE.Vector3(0, 0.55, -0.4), d: new THREE.Vector3(11, 8.6, 13).normalize() };
let etroit = false;
/** Recul qui fait tenir toute l'île, quel que soit le format de la fenêtre. */
const recul = () => Math.max(23, 25 / Math.max(camera.aspect, 0.45));

function cadrer() {
  etroit = innerWidth < 820;
  th.taille();
  decaler();
}
/** Panneau ouvert : le sujet se recentre dans la place qui reste. */
function decaler() {
  const L = innerWidth, H = innerHeight, o = lieu ? 1 : 0;
  camera.setViewOffset(L, H, o && !etroit ? Math.min(L * 0.46, 560) / 2 : 0, o && etroit ? H * 0.3 : 0, L, H);
}

/* ---------- déplacements ---------- */

let lieu = null, vol = null;
function voler(cible, position, fov = 28) {
  if (calme) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
    controles.target.copy(cible);
    camera.position.copy(position);
    return;
  }
  vol = { f0: camera.fov, f1: fov, t: 0, c0: controles.target.clone(), p0: camera.position.clone(), c1: cible, p1: position };
  controles.enabled = false;
}
const versAccueil = () => voler(ACCUEIL.c.clone(), ACCUEIL.c.clone().addScaledVector(ACCUEIL.d, recul()));

/* ---------- panneaux : le texte vient des pages simples, il n'est écrit qu'une fois ---------- */

const pages = new Map();
async function lire(url) {
  if (!pages.has(url)) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    pages.set(url, new DOMParser().parseFromString(await r.text(), 'text/html'));
  }
  return pages.get(url);
}

async function ouvrir(nom) {
  const lien = $(`[data-lieu="${nom}"]`), url = new URL(lien.href);
  lieu = nom;
  document.body.classList.add('ouvert');
  document.body.dataset.lieu = nom;
  const { c, d, f, z } = LIEUX[nom], cible = new THREE.Vector3(...c);
  voler(cible, cible.clone().add(new THREE.Vector3(...d).multiplyScalar(f ? 1 : etroit ? 1.7 : 1.2)), f ? (etroit ? 74 : f) : etroit ? undefined : z);
  if (nom === 'contact') monde.tel.recommencer();
  // Milo accompagne la visite, là où il a sa place
  monde.vie.suivre({ parcours: 'projets', contact: 'tamtrambus' }[nom] ?? nom);
  decaler();
  contenu.textContent = 'Chargement…';
  panneau.hidden = false;
  $('#fermer').focus({ preventScroll: true });
  try {
    const doc = await lire(url.pathname);
    if (lieu !== nom) return;
    const extrait = document.importNode(doc.querySelector(url.hash ? `${url.hash} .propos` : '[data-panneau]'), true);
    extrait.querySelectorAll('a[href]').forEach((a) => {
      const h = a.getAttribute('href');
      if (!/^(https?:|mailto:|\/)/.test(h)) a.href = new URL(h, url).href;
    });
    contenu.replaceChildren(extrait);
    if (!url.hash) contenu.append(Object.assign(document.createElement('a'), { href: url.pathname, className: 'bouton clair', textContent: 'Lire toute la page' }));
    panneau.scrollTop = 0;
  } catch {
    contenu.innerHTML = '<p>Ce panneau n’a pas pu se charger.</p>';
    contenu.append(Object.assign(document.createElement('a'), { href: url.href, className: 'bouton', textContent: 'Ouvrir la page' }));
  }
}
function fermer() {
  if (!lieu) return;
  const retour = $(`[data-lieu="${lieu}"]`);
  lieu = null;
  document.body.classList.remove('ouvert');
  panneau.hidden = true;
  monde.vie.suivre(null);
  decaler();
  versAccueil();
  retour.focus({ preventScroll: true });
}
$('#fermer').onclick = fermer;
addEventListener('keydown', (e) => e.key === 'Escape' && !document.querySelector('dialog[open]') && fermer());

/* ---------- étiquettes et zones cliquables ---------- */

const zones = [], etiquettes = [];
for (const [nom, { c, b, e }] of Object.entries(LIEUX)) {
  const z = new THREE.Mesh(new THREE.BoxGeometry(...b));
  z.position.set(...(nom === 'tamtrambus' ? [-1.7, 1.45, -2.25] : nom === 'projets' ? [-3.31, 1.8, 1.2] : nom === 'contact' ? [-2.55, 0.97, -1.8] : c));
  z.updateMatrixWorld();
  z.userData.lieu = nom;
  zones.push(z);
  const a = $(`[data-lieu="${nom}"]`);
  a.onclick = (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; // ouvrir la vraie page dans un onglet reste possible
    ev.preventDefault();
    ouvrir(nom);
  };
  etiquettes.push([a, new THREE.Vector3(...e)]);
}
/** Sous le pointeur. Une fois devant un lieu, sa zone laisse passer les clics vers les secrets qu'elle contient. */
const sous = (e) => { const v = th.viser(e, zones); return v?.lieu && v.lieu === lieu ? th.viser(e) ?? v : v; };
let appui = null;
canvas.addEventListener('pointerdown', (e) => {
  appui = [e.clientX, e.clientY];
  document.body.classList.add('touche'); // l'aide a servi, elle s'efface
});
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) > 6) return; // c'était une rotation
  const v = sous(e);
  // de loin, un projet s'ouvre d'abord ; une fois devant, on peut jouer avec ce qu'il y a dessus
  if (v?.agir) v.agir();
  else if (v?.lieu && v.lieu !== lieu) ouvrir(v.lieu);
  else if (!v) fermer();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.buttons || e.pointerType !== 'mouse') return;
  const v = sous(e);
  canvas.style.cursor = v ? 'pointer' : 'grab';
  for (const [a] of etiquettes) a.classList.toggle('vise', a.dataset.lieu === v?.lieu);
});

/* ---------- jour et nuit ---------- */

const bouton = $('#nuit');
const dire = () => {
  bouton.textContent = etat.nuit ? 'Passer au jour' : 'Passer à la nuit';
  document.documentElement.classList.toggle('nuit', !!etat.nuit);
};
bouton.onclick = () => { etat.nuit = 1 - etat.nuit; dire(); };
dire();

/* ---------- à chaque image ---------- */

const v = new THREE.Vector3();
th.chaque.push((dt) => {
  if (vol) {
    vol.t = Math.min(1, vol.t + dt / 1.4);
    const k = vol.t < 0.5 ? 4 * vol.t ** 3 : 1 - (-2 * vol.t + 2) ** 3 / 2;
    controles.target.lerpVectors(vol.c0, vol.c1, k);
    camera.position.lerpVectors(vol.p0, vol.p1, k);
    camera.fov = vol.f0 + (vol.f1 - vol.f0) * k;
    camera.updateProjectionMatrix();
    camera.lookAt(controles.target);
    if (vol.t === 1) { vol = null; controles.enabled = true; }
  } else controles.update();
  camera.updateMatrixWorld();
  if (!lieu && !etroit) for (const [a, p] of etiquettes) {
    v.copy(p).project(camera);
    a.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
  }
});

cadrer();
controles.target.copy(ACCUEIL.c);
camera.position.copy(ACCUEIL.c).addScaledVector(ACCUEIL.d, recul()); // le cadrage de l'image d'attente : le passage à la 3D ne se voit pas
controles.minDistance = 2.2;
controles.maxDistance = 62;
addEventListener('resize', () => { cadrer(); if (!lieu) versAccueil(); });
document.addEventListener('visibilitychange', () => (document.hidden ? th.pauser() : th.jouer()));
await th.preparer();
th.jouer();
document.body.classList.add('pret');
