// Le rendu, commun au bureau 3D et au voyage de l'accueil : qualité selon la machine, jour et nuit, secrets cliquables.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { creerOcclusion } from './scene/occlusion.js';
import { creerScene } from './scene/index.js';
import { suivre } from './reseau.js';
import { suivreStation } from './led.js';
import { trouver, son, complet, quandComplet } from './oeufs.js';

export const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const heure = +new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', timeZone: 'Europe/Paris' }).formatToParts(new Date()).find((p) => p.type === 'hour').value;
export const nuitDehors = heure < 8 || heure >= 18 ? 1 : 0;

/** Lève une erreur si WebGL manque : à la page de proposer autre chose. `abandon` : la machine ne suit pas, même au plus bas. */
export async function creerTheatre(canvas, { abandon } = {}) {
  const rendu = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  rendu.setClearColor(0, 0);
  rendu.shadowMap.enabled = true;
  rendu.toneMapping = THREE.NeutralToneMapping;
  await Promise.race([document.fonts.load('700 20px "Overpass Variable"'), new Promise((r) => setTimeout(r, 1500))]);
  const monde = creerScene({ trouver, son }), { scene } = monde;
  const pmrem = new THREE.PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  if (complet()) monde.feter(); else quandComplet(monde.feter);

  const camera = new THREE.PerspectiveCamera(28, 1, 0.3, 90), tactile = matchMedia('(pointer: coarse)').matches;
  let finesse = Math.min(devicePixelRatio, 2), riche = !tactile, chaine;
  function taille(L = innerWidth, H = innerHeight) {
    camera.aspect = L / H;
    camera.updateProjectionMatrix();
    rendu.setPixelRatio(finesse);
    rendu.setSize(L, H, false);
    if (!riche) { chaine?.dispose(); chaine = null; return; }
    chaine ??= creerOcclusion(rendu, scene, camera);
    chaine.taille(Math.round(L * finesse), Math.round(H * finesse));
  }

  const etat = { nuit: nuitDehors, vue: nuitDehors };
  monde.nuit(etat.vue);
  let avant = performance.now(), temps = 8, lent = 0, grace = 2.5, marche = false, arrets = [];
  const chaque = [];
  function image(maintenant) {
    const reel = (maintenant - avant) / 1000, dt = Math.min(Math.max(reel, 0), 0.1);
    avant = maintenant;
    if (!calme) temps += dt;
    // Machine qui peine : on retire l'occlusion, puis on baisse la finesse, plutôt que de saccader.
    lent = reel < 0.5 ? lent * 0.96 + (reel > 0.026 ? 0.04 : 0) : lent;
    if ((grace -= dt) > 0) lent = 0; // la compilation des ombrages saccade toujours un peu au début
    if (lent > 0.62) {
      lent = 0;
      grace = 1;
      if (riche) riche = false;
      else if (finesse > 0.8) finesse = Math.max(0.8, finesse * 0.75);
      else if (rendu.shadowMap.autoUpdate) rendu.shadowMap.autoUpdate = false;
      else return abandon?.();
      const v = rendu.getSize(new THREE.Vector2());
      taille(v.x, v.y);
    }
    if (etat.vue !== etat.nuit) {
      etat.vue = calme ? etat.nuit : THREE.MathUtils.damp(etat.vue, etat.nuit, 3.2, dt);
      if (Math.abs(etat.vue - etat.nuit) < 0.004) etat.vue = etat.nuit;
      monde.nuit(etat.vue);
    }
    for (const f of chaque) f(dt);
    monde.animer(temps, calme ? 0 : dt, maintenant / 1000, camera.position);
    if (chaine) chaine.rendre(); else rendu.render(scene, camera);
  }

  /* secrets */
  const rayon = new THREE.Raycaster(), souris = new THREE.Vector2();
  /** Ce qui se trouve sous le pointeur, parmi les secrets et d'autres zones. */
  function viser(ev, autres = []) {
    const r = canvas.getBoundingClientRect();
    souris.set(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2);
    rayon.setFromCamera(souris, camera);
    return rayon.intersectObjects([...monde.oeufs, ...autres])[0]?.object.userData;
  }

  return {
    THREE, rendu, camera, monde, etat, chaque, taille, viser,
    jouer() { if (marche) return; marche = true; avant = performance.now(); arrets = [suivre(), suivreStation()]; rendu.setAnimationLoop(image); },
    pauser() { if (!marche) return; marche = false; arrets.forEach((f) => f()); rendu.setAnimationLoop(null); },
    figer(t) { temps = t; image(performance.now()); },
    detruire() { this.pauser(); chaine?.dispose(); rendu.dispose(); },
  };
}
