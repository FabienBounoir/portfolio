// Le rendu, commun au bureau 3D et au voyage de l'accueil : qualité selon la machine, jour et nuit, secrets cliquables.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { creerOcclusion } from './scene/occlusion.js';
import { creerScene } from './scene/index.js';
import { suivre } from './reseau.js';
import { suivreStation } from './led.js';
import { souffler } from './scene/outils.js';
import { trouver, son, complet, quandComplet } from './oeufs.js';

export const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const heure = +new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', timeZone: 'Europe/Paris' }).formatToParts(new Date()).find((p) => p.type === 'hour').value;
export const nuitDehors = heure < 8 || heure >= 18 ? 1 : 0;

/** Les réglages auxquels la machine s'est arrêtée la dernière fois : inutile de saccader à chaque visite pour les retrouver. */
const memoire = { lire() { try { const m = JSON.parse(localStorage.getItem('qualite2')); return m && Date.now() - m.le < 7 * 864e5 ? m : null; } catch { return null; } }, noter(m) { try { localStorage.setItem('qualite2', JSON.stringify({ ...m, le: Date.now() })); } catch { /* stockage bloqué */ } } };

/** Le temps entre deux images quand on ne dessine rien : 16 ms d'ordinaire, 33 en économie d'énergie. Le plus court est le bon. */
const cadence = () => new Promise((fin) => { let avant = 0, court = 1, n = 0; (function f(t) { if (avant) court = Math.min(court, (t - avant) / 1000); avant = t; if (n++ < 6) requestAnimationFrame(f); else fin(court); })(0); });

/** Lève une erreur si WebGL manque : à la page de proposer autre chose. `abandon` : la machine ne suit pas, même au plus bas (`tolerance` : le temps par image qu'on accepte alors). `creer` : la scène à jouer. */
export async function creerTheatre(canvas, { abandon, tolerance = 0, reglage, creer = creerScene } = {}) {
  const rendu = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  rendu.setClearColor(0, 0);
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.autoUpdate = false; // c'est image() qui décide quand les refaire
  rendu.debug.checkShaderErrors = import.meta.env.DEV; // la vérification force à attendre chaque ombrage
  rendu.toneMapping = THREE.NeutralToneMapping;
  await Promise.race([document.fonts.load('700 20px "Overpass Variable"'), new Promise((r) => setTimeout(r, 1500))]);
  const monde = await creer({ trouver, son }), { scene } = monde;
  await souffler();
  const pmrem = new THREE.PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  if (monde.feter) { if (complet()) monde.feter(); else quandComplet(monde.feter); }

  const camera = new THREE.PerspectiveCamera(28, 1, 0.3, 90), tactile = matchMedia('(pointer: coarse)').matches;
  // peu de cœurs, ou puce graphique intégrée : on commence léger au lieu de saccader d'abord
  const gl = rendu.getContext(), puce = gl.getExtension('WEBGL_debug_renderer_info') ? gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  const petit = (navigator.hardwareConcurrency ?? 8) <= 4 || /intel(?!.*arc)|radeon(\(tm\))? graphics|vega \d+ |swiftshader|llvmpipe|basic render/i.test(puce), connu = reglage ?? memoire.lire();
  // `ombres` : une image sur combien les ombres portées sont refaites ; 0, plus jamais
  let finesse = Math.min(devicePixelRatio, connu?.finesse ?? (petit ? 1 : 2)), riche = connu?.riche ?? !(tactile || petit), ombres = connu?.ombres ?? (petit ? 3 : 2), numero = 0, chaine;
  const ombragesPrets = async () => { while (!rendu.info.programs.every((p) => p.isReady())) await new Promise((r) => setTimeout(r, 15)); };
  /** Compile en arrière-plan, puis dessine une première image : la suite démarre sans à-coup. À appeler une fois la caméra placée. */
  async function preparer() {
    if (chaine) chaine.compiler(); else rendu.compile(scene, camera);
    await ombragesPrets();
    avant = performance.now();
    image(avant);
  }
  /** Machine qui peine : on retire l'occlusion, puis on baisse la finesse, puis on fige les ombres. */
  async function alleger() {
    if (mesure) return;
    // le navigateur est peut-être bridé à 30 images par seconde : ce n'est pas la machine qui peine, alléger n'y changerait rien
    mesure = true;
    const s = Math.min(0.055, Math.max(0.026, (await cadence()) * 1.5)), bride = s > seuil * 1.1;
    mesure = false;
    seuil = s;
    grace = 1;
    if (bride) return;
    if (riche) {
      // sans l'occlusion, tous les ombrages changent : on les prépare avant de basculer
      riche = false;
      grace = Infinity;
      rendu.setRenderTarget(null);
      rendu.compile(scene, camera);
      await ombragesPrets();
    } else if (finesse > 0.8) finesse = Math.max(0.8, finesse * 0.75);
    else if (ombres) ombres = 0;
    else return void (moyenne > tolerance && abandon?.());
    grace = 1;
    memoire.noter({ riche, finesse, ombres });
    const v = rendu.getSize(new THREE.Vector2());
    taille(v.x, v.y);
  }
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
  let avant = performance.now(), temps = 8, lent = 0, moyenne = 0, seuil = 0.026, mesure = false, grace = 2.5, marche = false, arrets = [];
  const chaque = [];
  function image(maintenant) {
    const reel = (maintenant - avant) / 1000, dt = Math.min(Math.max(reel, 0), 0.1);
    avant = maintenant;
    if (mesure) return;
    if (!calme) temps += dt;
    // très lent, on réagit plus vite
    if (reel < 0.5) { const k = reel > 0.06 ? 0.12 : 0.04; lent = lent * (1 - k) + (reel > seuil ? k : 0); moyenne += (reel - moyenne) * 0.05; }
    if ((grace -= Math.min(reel, 0.5)) > 0) lent = 0; // la compilation des ombrages saccade toujours un peu au début
    if (lent > 0.62) { lent = 0; alleger(); }
    if (etat.vue !== etat.nuit) {
      etat.vue = calme ? etat.nuit : THREE.MathUtils.damp(etat.vue, etat.nuit, 3.2, dt);
      if (Math.abs(etat.vue - etat.nuit) < 0.004) etat.vue = etat.nuit;
      monde.nuit(etat.vue);
    }
    for (const f of chaque) f(dt);
    monde.animer(temps, calme ? 0 : dt, maintenant / 1000, camera.position);
    rendu.shadowMap.needsUpdate = !numero || (ombres > 0 && numero % ombres === 0);
    numero++;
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
    THREE, rendu, camera, monde, etat, chaque, taille, viser, preparer,
    jouer() { if (marche) return; marche = true; avant = performance.now(); arrets = creer === creerScene ? [suivre(), suivreStation()] : []; rendu.setAnimationLoop(image); },
    pauser() { if (!marche) return; marche = false; arrets.forEach((f) => f()); rendu.setAnimationLoop(null); },
    figer(t) { temps = t; numero = 0; image(performance.now()); },
    detruire() { this.pauser(); chaine?.dispose(); rendu.dispose(); },
  };
}
