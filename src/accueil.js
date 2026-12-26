import './pages.css';
import { traverser } from './oeufs.js';
import { dessiner, etat, suivre } from './reseau.js';
import { peindreLed, rangees, suivreStation } from './led.js';

const $ = (s) => document.querySelector(s), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Rien ne tourne ni ne se télécharge tant que l'élément n'est pas à l'écran. */
function siVisible(el, debut) {
  let fin;
  new IntersectionObserver(([e]) => { fin?.(); fin = null; if (e.isIntersecting) fin = debut(); }).observe(el);
}

/* ---------- combien de véhicules roulent, et la carte quand la page en a une ---------- */

const releve = $('#releve'), toile = $('#reseau');
if (releve) {
  const ctx = toile?.getContext('2d');
  let visible = false, avant = 0;
  const image = (t) => {
    if (!visible || !ctx) return;
    dessiner(ctx, toile.width, toile.height, calme ? 9 : Math.min((t - avant) / 1000, 0.1), { bord: '#fff', bus: '#7f93b8' });
    avant = t;
    if (!calme) requestAnimationFrame(image);
  };
  const dire = () => {
    const { trams: t, bus: b } = etat, liste = [t && `${t} tram${t > 1 ? 's' : ''}`, b && `${b} bus`].filter(Boolean).join(' et ');
    releve.textContent =
      etat.statut === 'panne' ? 'Les positions ne répondent pas pour l’instant.'
      : !liste ? 'Le réseau dort à cette heure-ci. Reviens au petit matin.'
      : `En ce moment : ${liste} en circulation.`;
    if (calme) requestAnimationFrame(image);
  };
  if (toile) new ResizeObserver(() => {
    const k = Math.min(devicePixelRatio, 2);
    toile.width = toile.clientWidth * k;
    toile.height = toile.clientHeight * k;
    if (calme) requestAnimationFrame(image);
  }).observe(toile);
  siVisible(toile ?? releve, () => { visible = true; requestAnimationFrame(image); const f = suivre(dire); return () => { visible = false; f(); }; });
}

/* ---------- le panneau lumineux ---------- */

const led = $('#led');
if (led) {
  const ctx = led.getContext('2d');
  led.width = 1120;
  led.height = 336;
  const peindre = () => {
    const r = rangees(3);
    peindreLed(ctx, led.width, led.height, r);
    led.setAttribute('aria-label', `Prochains trams à Comédie : ${r.map(([l, d, m]) => `${l ? `ligne ${l}, ` : ''}${d} ${m}`).join(' ; ')}`);
  };
  peindre();
  siVisible(led, () => { const f = suivreStation(peindre), id = setInterval(peindre, 10000); return () => { f(); clearInterval(id); }; });
}

/* ---------- l'accueil : ambiances, plan de ligne, et la 3D si la machine s'y prête ---------- */

const etapes = [...document.querySelectorAll('[data-plan]')];
if (etapes.length) {
  const racine = document.documentElement, corps = document.body, liens = [...document.querySelectorAll('.plan a')];
  const suivreEtape = () => {
    const y = scrollY + innerHeight / 2, i = Math.max(0, etapes.findLastIndex((s) => s.offsetTop <= y)), s = etapes[i], suite = etapes[i + 1];
    corps.dataset.etape = s.dataset.plan;
    liens.forEach((a, k) => a.toggleAttribute('aria-current', k === i));
    const c = (e) => e.offsetTop + e.offsetHeight / 2, j = y < c(s) && i ? i - 1 : Math.min(i, etapes.length - 2);
    racine.style.setProperty('--avancee', suite || y < c(s) ? Math.min(1, Math.max(0, (j + (y - c(etapes[j])) / (c(etapes[j + 1]) - c(etapes[j]))) / (etapes.length - 1))) : 1);
  };
  addEventListener('scroll', suivreEtape, { passive: true });
  addEventListener('resize', suivreEtape);
  suivreEtape();

  const bouton = $('#couper'), scene = $('#scene');
  const lireChoix = () => { try { return localStorage.getItem('3d'); } catch { return null; } };
  const noter = (v) => { try { localStorage.setItem('3d', v); } catch { /* stockage bloqué */ } };
  const large = matchMedia('(min-width: 1000px)');
  const capable = () => large.matches && !calme && !navigator.connection?.saveData && (navigator.deviceMemory ?? 8) >= 4 && (navigator.hardwareConcurrency ?? 8) >= 4
    && !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
  let fin = null, enCours = false;
  /** La 3D change la hauteur des sections : celle qu'on lit reste à sa place, ou celle que le lien demande en arrivant (`#projets`). */
  let ancre = performance.getEntriesByType('navigation')[0]?.type === 'navigate' && document.getElementById(location.hash.slice(1));
  function animer(oui) {
    const s = ancre || etapes.find((e) => e.dataset.plan === corps.dataset.etape), y = ancre ? 0 : s.getBoundingClientRect().top;
    ancre = null;
    corps.classList.toggle('vivant', oui);
    scrollBy({ top: s.getBoundingClientRect().top - y, behavior: 'instant' });
  }
  function eteindre() { animer(false); scene.classList.remove('prete'); fin?.(); fin = null; scene.replaceChildren(); bouton.textContent = 'Animer en 3D'; suivreEtape(); }
  async function allumer() {
    if (enCours || fin) return;
    enCours = true;
    bouton.textContent = 'Chargement…';
    const canvas = document.createElement('canvas');
    scene.replaceChildren(canvas);
    animer(true);
    try {
      const { voyager } = await import('./voyage.js');
      fin = await voyager(canvas, etapes, () => { eteindre(); });
      scene.classList.add('prete');
      bouton.textContent = 'Couper la 3D';
    } catch (e) { console.warn('3D indisponible :', e); eteindre(); bouton.hidden = true; }
    enCours = false;
    suivreEtape();
  }
  bouton.textContent = 'Animer en 3D';
  bouton.hidden = !capable();
  bouton.onclick = () => { if (fin) { eteindre(); noter('non'); } else { noter('oui'); allumer(); } };
  large.addEventListener('change', () => { if (!large.matches && fin) eteindre(); bouton.hidden = !capable(); });
  if (capable() && lireChoix() !== 'non') (window.requestIdleCallback ?? setTimeout)(allumer);
}

if (location.hash === '#milo') traverser();
