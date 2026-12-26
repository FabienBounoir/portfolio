/** Charge une scène 3D quand on s'approche de son cadre, si la machine sait en faire. Sinon, la page reste comme elle est. */
export function allumer(cadre, charger, apres = () => {}) {
  if (navigator.connection?.saveData || !document.createElement('canvas').getContext('webgl2')) return;
  const vigie = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    vigie.disconnect();
    const canvas = document.createElement('canvas');
    let scene = null;
    canvas.setAttribute('aria-hidden', 'true');
    cadre.prepend(canvas);
    cadre.classList.add('vivant');
    const eteindre = () => { scene?.detruire(); scene = null; canvas.remove(); cadre.classList.remove('vivant', 'pret'); apres(null); };
    try {
      scene = await charger(canvas, eteindre);
      cadre.classList.add('pret');
      apres(scene);
    } catch (x) { console.warn('3D indisponible :', x); eteindre(); }
  }, { rootMargin: '900px' });
  vigie.observe(cadre.parentElement); // le cadre lui-même peut être caché tant que la scène n’est pas là
}
