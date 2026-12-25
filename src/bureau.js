import '@fontsource-variable/overpass';
import './bureau.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { creerScene, LIEUX } from './scene.js';
import { suivre } from './reseau.js';

const $ = (s) => document.querySelector(s);
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const panneau = $('#panneau'), contenu = $('#contenu'), canvas = $('canvas');

/* ---------- rendu ---------- */

let rendu;
try {
  rendu = new THREE.WebGLRenderer({ canvas, antialias: true });
} catch {
  document.body.classList.add('sans3d'); // la page affiche alors ses liens vers la version simple
  throw new Error('WebGL indisponible');
}
rendu.shadowMap.enabled = true;
rendu.toneMapping = THREE.NeutralToneMapping;

const { scene, nuit, animer } = creerScene();
const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 110);
const controles = new OrbitControls(camera, canvas);
Object.assign(controles, { enableDamping: true, enablePan: false, minAzimuthAngle: 0.08, maxAzimuthAngle: Math.PI * 0.46, minPolarAngle: 0.5, maxPolarAngle: 1.42 });

const ACCUEIL = { c: new THREE.Vector3(0, 0.45, 0), d: new THREE.Vector3(11, 8.5, 13).normalize() };
let finesse = Math.min(devicePixelRatio, 2), etroit = false;

/** Recul qui fait tenir toute la pièce, quel que soit le format de la fenêtre. */
const recul = () => Math.max(18.5, 21.5 / Math.max(camera.aspect, 0.42));

function cadrer() {
  const L = innerWidth, H = innerHeight;
  etroit = L < 820;
  camera.aspect = L / H;
  rendu.setPixelRatio(finesse);
  rendu.setSize(L, H, false);
  decaler();
}
/** Panneau ouvert : le sujet se recentre dans la place qui reste. */
function decaler() {
  const L = innerWidth, H = innerHeight, o = lieu ? 1 : 0;
  camera.setViewOffset(L, H, o && !etroit ? Math.min(L * 0.46, 560) / 2 : 0, o && etroit ? H * 0.3 : 0, L, H);
}

/* ---------- déplacements ---------- */

let lieu = null, vol = null;
function voler(cible, position) {
  if (calme) {
    controles.target.copy(cible);
    camera.position.copy(position);
    return;
  }
  vol = { t: 0, c0: controles.target.clone(), p0: camera.position.clone(), c1: cible, p1: position };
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
  const { c, d } = LIEUX[nom], cible = new THREE.Vector3(...c);
  voler(cible, cible.clone().add(new THREE.Vector3(...d).multiplyScalar(etroit ? 1.7 : 1.25)));
  decaler();
  contenu.textContent = 'Chargement…';
  panneau.hidden = false;
  $('#fermer').focus({ preventScroll: true });
  try {
    const doc = await lire(url.pathname);
    if (lieu !== nom) return;
    const extrait = document.importNode(doc.querySelector(url.hash || '[data-panneau]'), true);
    extrait.querySelectorAll('a[href]').forEach((a) => {
      const h = a.getAttribute('href');
      if (!/^(https?:|mailto:|\/)/.test(h)) a.href = new URL(h, url).href;
    });
    contenu.replaceChildren(extrait);
    if (!url.hash) {
      const a = Object.assign(document.createElement('a'), { href: url.pathname, className: 'bouton', textContent: 'Lire toute la page' });
      contenu.append(a);
    }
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
  decaler();
  versAccueil();
  retour.focus({ preventScroll: true });
}
$('#fermer').onclick = fermer;
addEventListener('keydown', (e) => e.key === 'Escape' && fermer());

/* ---------- étiquettes et zones cliquables ---------- */

const zones = [], etiquettes = [];
for (const [nom, { c, b, e }] of Object.entries(LIEUX)) {
  const z = new THREE.Mesh(new THREE.BoxGeometry(...b));
  z.position.set(...c);
  z.updateMatrixWorld();
  z.userData.nom = nom;
  zones.push(z);
  const a = $(`[data-lieu="${nom}"]`);
  a.onclick = (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return; // ouvrir la vraie page dans un onglet reste possible
    ev.preventDefault();
    ouvrir(nom);
  };
  etiquettes.push([a, new THREE.Vector3(...e)]);
}
const rayon = new THREE.Raycaster(), souris = new THREE.Vector2();
const vise = (ev) => {
  souris.set((ev.clientX / innerWidth) * 2 - 1, 1 - (ev.clientY / innerHeight) * 2);
  rayon.setFromCamera(souris, camera);
  return rayon.intersectObjects(zones)[0]?.object.userData.nom;
};
let appui = null;
canvas.addEventListener('pointerdown', (e) => {
  appui = [e.clientX, e.clientY];
  document.body.classList.add('touche'); // l'aide a servi, elle s'efface
});
canvas.addEventListener('pointerup', (e) => {
  if (!appui || Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) > 6) return; // c'était une rotation
  const nom = vise(e);
  if (nom && nom !== lieu) ouvrir(nom);
  else if (!nom) fermer();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.buttons || e.pointerType !== 'mouse') return;
  const nom = vise(e);
  canvas.style.cursor = nom ? 'pointer' : 'grab';
  for (const [a] of etiquettes) a.classList.toggle('vise', a.dataset.lieu === nom);
});

/* ---------- jour et nuit, à l'heure de Montpellier ---------- */

const heure = +new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', timeZone: 'Europe/Paris' }).formatToParts(new Date()).find((p) => p.type === 'hour').value;
let nuitVoulue = heure < 8 || heure >= 18 ? 1 : 0, nuitVue = nuitVoulue;
const bouton = $('#nuit');
const dire = () => {
  bouton.textContent = nuitVoulue ? 'Passer au jour' : 'Passer à la nuit';
  document.body.classList.toggle('nuit', !!nuitVoulue);
};
bouton.onclick = () => { nuitVoulue = 1 - nuitVoulue; dire(); };
dire();
nuit(nuitVue);

/* ---------- boucle ---------- */

const v = new THREE.Vector3();
let avant = performance.now(), temps = 8, lent = 0;
function image(maintenant) {
  const reel = (maintenant - avant) / 1000, dt = Math.min(reel, 0.1);
  avant = maintenant;
  if (!calme) temps += dt;

  // Machine qui peine : on baisse la finesse par paliers plutôt que de saccader.
  lent = reel < 0.5 ? lent * 0.95 + (reel > 0.028 ? 0.05 : 0) : lent;
  if (lent > 0.6 && finesse > 0.75) {
    finesse = Math.max(0.75, finesse * 0.8);
    lent = 0;
    if (finesse < 1) rendu.shadowMap.autoUpdate = false;
    cadrer();
  }
  if (vol) {
    vol.t = Math.min(1, vol.t + dt / 1.3);
    const k = vol.t < 0.5 ? 4 * vol.t ** 3 : 1 - (-2 * vol.t + 2) ** 3 / 2;
    controles.target.lerpVectors(vol.c0, vol.c1, k);
    camera.position.lerpVectors(vol.p0, vol.p1, k);
    camera.lookAt(controles.target);
    if (vol.t === 1) { vol = null; controles.enabled = true; }
  } else controles.update();

  if (nuitVue !== nuitVoulue) {
    nuitVue = calme ? nuitVoulue : THREE.MathUtils.damp(nuitVue, nuitVoulue, 3.5, dt);
    if (Math.abs(nuitVue - nuitVoulue) < 0.004) nuitVue = nuitVoulue;
    nuit(nuitVue);
  }
  animer(temps, dt, maintenant / 1000);
  rendu.render(scene, camera);

  for (const [a, p] of etiquettes) {
    v.copy(p).project(camera);
    a.style.transform = `translate(${((v.x + 1) / 2) * innerWidth}px, ${((1 - v.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
  }
}

await Promise.race([document.fonts.load('700 20px "Overpass Variable"'), new Promise((r) => setTimeout(r, 1500))]);
cadrer();
camera.updateProjectionMatrix();
controles.target.copy(ACCUEIL.c);
camera.position.copy(ACCUEIL.c).addScaledVector(ACCUEIL.d, recul());
controles.minDistance = 3;
controles.maxDistance = 56;
addEventListener('resize', () => { cadrer(); if (!lieu) versAccueil(); });
suivre();
rendu.setAnimationLoop(image);
document.body.classList.add('pret');
