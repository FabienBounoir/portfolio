import './pages.css';
import './oeufs.js';
import { compter, simuler, HZ } from './repetitions.js';
import { allumer } from './veille.js';

const $ = (s) => document.querySelector(s);
const toile = $('#courbe'), ctx = toile.getContext('2d'), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const VITESSE = 2; // la série défile deux fois plus vite qu'en vrai
const PISTES = { curl: [[3, 1], [4, 1], [8, 0.22]], developpe: [[1, 2.2], [0, 2.2], [3, 1]], presse: [[1, 2.2], [0, 2.2], [3, 1]] };
let cycle = 0, scene = null;

$('#reps').oninput = (e) => ($('#nb').textContent = e.target.value);

function tracer(signal, fin, exercice, sommets) {
  const k = Math.min(devicePixelRatio, 2), L = (toile.width = toile.clientWidth * k), H = (toile.height = toile.clientHeight * k);
  const st = getComputedStyle(document.body), couleurs = ['--l1', '--l2', '--l5'].map((c) => st.getPropertyValue(c));
  const X = (i) => (i / signal.length) * L;
  ctx.fillStyle = ctx.strokeStyle = st.color;
  ctx.globalAlpha = 0.25;
  for (const s of sommets) if (s * HZ <= fin) ctx.fillRect(X(s * HZ) - k, 0, 2 * k, H);
  ctx.globalAlpha = 1;
  PISTES[exercice].forEach(([c, gain], p) => {
    // light-dark() n'est pas lisible par le canvas : on passe par un élément
    toile.style.color = couleurs[p];
    ctx.strokeStyle = getComputedStyle(toile).color;
    ctx.lineWidth = 2.25 * k;
    ctx.beginPath();
    for (let i = 0; i < fin; i += 2) ctx.lineTo(X(i), H * (0.2 + 0.3 * p) - signal[i][c] * gain * H * 0.11);
    ctx.stroke();
  });
}

$('#lancer').onclick = async () => {
  const moi = ++cycle, exercice = $('[name=exercice]:checked').value, voulu = +$('#reps').value;
  const signal = simuler(exercice, voulu), total = compter(signal, HZ);
  let t0, dernier = -9, vu = { reps: 0, sommets: [] };
  const finir = () => {
    tracer(signal, signal.length, exercice, total.sommets);
    scene?.finir(total.reps);
    const juste = total.reps === voulu;
    $('#verdict').textContent = exercice === 'presse' ? 'Rien à compter.' : `${total.reps} répétitions comptées.`;
    $('#explication').textContent =
      exercice === 'presse' ? 'À la presse, le poignet ne bouge pas. La vraie montre ne compte rien non plus : on valide la série d’un toucher.'
      : juste ? 'C’est le bon compte. Les traits verticaux sont les gestes repérés.'
      : `Il y en avait ${voulu}. Ça arrive aussi à la vraie montre : on corrige avec la couronne.`;
  };
  $('#verdict').textContent = 'En place…';
  $('#explication').textContent = 'La série défile deux fois plus vite qu’en vrai.';
  await scene?.approcher(exercice, voulu);
  if (moi !== cycle) return;
  if (calme) return finir();
  const image = (t) => {
    if (moi !== cycle) return;
    t0 ??= t;
    const fin = Math.floor(((t - t0) / 1000) * HZ * VITESSE);
    if (fin >= signal.length) return finir();
    if (fin - dernier > HZ / 2) { // comme la montre, on recompte à mesure que le signal arrive
      vu = compter(signal.slice(0, fin), HZ);
      dernier = fin;
      $('#verdict').textContent = vu.reps ? `${vu.reps}` : 'J’écoute le poignet…';
    }
    tracer(signal, fin, exercice, vu.sommets);
    scene?.suivre(signal, fin, vu.reps);
    requestAnimationFrame(image);
  };
  requestAnimationFrame(image);
};
// choisir un exercice emmène la caméra au bon poste
document.querySelectorAll('[name=exercice]').forEach((r) => (r.onchange = () => { cycle++; scene?.choisir(r.value); ctx.clearRect(0, 0, toile.width, toile.height); $('#verdict').textContent = 'Prêt.'; }));

allumer($('#salle'), async (canvas, eteindre) => (await import('./salle3d.js')).monter(canvas, { lancer: () => $('#lancer').click(), pistes: PISTES }, eteindre), (s) => {
  scene = s;
  // une première série part toute seule, quand la scène est bien en vue
  if (s && !calme) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); if (!cycle) $('#lancer').click(); } }, { threshold: 0.7 }).observe($('#salle'));
});
