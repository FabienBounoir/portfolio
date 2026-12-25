import './pages.css';
import { dessiner, etat, suivre } from './reseau.js';

const toile = document.querySelector('#reseau');
if (toile) {
  const ctx = toile.getContext('2d'), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = false, avant = 0, arreter;
  const image = (t) => {
    if (!visible) return;
    dessiner(ctx, toile.width, toile.height, calme ? 9 : Math.min((t - avant) / 1000, 0.1), { fond: '#0d1a33', bord: '#fff', bus: '#7f93b8' });
    avant = t;
    if (!calme) requestAnimationFrame(image);
  };
  const dire = () => {
    const { trams: t, bus: b } = etat, liste = [t && `${t} tram${t > 1 ? 's' : ''}`, b && `${b} bus`].filter(Boolean).join(' et ');
    document.querySelector('#releve').textContent =
      etat.statut === 'panne' ? 'Les positions ne répondent pas pour l’instant. Le tracé des lignes reste juste.'
      : !liste ? 'Le réseau dort à cette heure-ci. Reviens au petit matin.'
      : `En ce moment : ${liste} en circulation.`;
    if (calme) requestAnimationFrame(image);
  };
  new ResizeObserver(() => {
    const k = Math.min(devicePixelRatio, 2);
    toile.width = toile.clientWidth * k;
    toile.height = toile.clientHeight * k;
    if (calme) requestAnimationFrame(image);
  }).observe(toile);
  // Rien ne tourne ni ne se télécharge tant que la carte n'est pas à l'écran.
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    arreter?.();
    arreter = null;
    if (visible) { arreter = suivre(dire); requestAnimationFrame(image); }
  }).observe(toile);
}
