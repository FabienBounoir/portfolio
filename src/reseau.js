// Le réseau TaM en direct, dessiné sur un canvas : sert à la page TamTramBus et à l'écran du bureau 3D.
import lignes from './lignes.json';

const API = 'https://tamtrambus.bounsbot.com/v1/vehicles';
const KX = Math.cos((43.61 * Math.PI) / 180); // un degré de longitude est plus court qu'un degré de latitude
const couleurs = Object.fromEntries(lignes.map((l) => [l.n, l.c]));

const pts = lignes.flatMap((l) => l.t.flat());
const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
const boite = { x: Math.min(...xs), X: Math.max(...xs), y: Math.min(...ys), Y: Math.max(...ys) };

/** Véhicules affichés : id → position courante, qui glisse vers la dernière position reçue. */
const parc = new Map();
export const etat = { statut: 'attente', trams: 0, bus: 0 };

async function relever() {
  try {
    const r = await fetch(API, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(r.status);
    const recus = (await r.json()).filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lng));
    const vus = new Set();
    for (const v of recus) {
      vus.add(v.id);
      const p = parc.get(v.id) ?? { x: v.lng, y: v.lat };
      parc.set(v.id, Object.assign(p, { vx: v.lng, vy: v.lat, ligne: v.lineId }));
    }
    for (const id of parc.keys()) if (!vus.has(id)) parc.delete(id);
    etat.trams = recus.filter((v) => /^[1-5]$/.test(v.lineId)).length;
    etat.bus = recus.length - etat.trams;
    etat.statut = 'direct';
  } catch {
    etat.statut = parc.size ? 'direct' : 'panne'; // une coupure passagère ne vide pas la carte
  }
}

/** Relève les positions toutes les 20 s, onglet visible seulement. Renvoie de quoi arrêter. */
export function suivre(apres = () => {}) {
  const tour = () => document.hidden || relever().then(apres);
  tour();
  const id = setInterval(tour, 20000);
  return () => clearInterval(id);
}

/** @param fond couleurs du dessin : { fond, bord, bus } */
export function dessiner(ctx, L, H, dt, { fond, bord, bus }) {
  const m = Math.min(L, H) * 0.07;
  const k = Math.min((L - 2 * m) / ((boite.X - boite.x) * KX), (H - 2 * m) / (boite.Y - boite.y));
  const ox = (L - (boite.X - boite.x) * KX * k) / 2, oy = (H - (boite.Y - boite.y) * k) / 2;
  const X = (x) => ox + (x - boite.x) * KX * k, Y = (y) => oy + (boite.Y - y) * k;
  const u = Math.min(L, H) / 100;

  if (fond) { ctx.fillStyle = fond; ctx.fillRect(0, 0, L, H); } else ctx.clearRect(0, 0, L, H);
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const l of lignes) {
    ctx.strokeStyle = l.c;
    ctx.lineWidth = u * 1.3;
    for (const t of l.t) {
      ctx.beginPath();
      for (const [x, y] of t) ctx.lineTo(X(x), Y(y));
      ctx.stroke();
    }
  }
  const pas = 1 - Math.exp(-dt / 2);
  const tous = [...parc.values()].sort((a, b) => !!couleurs[a.ligne] - !!couleurs[b.ligne]);
  for (const v of tous) {
    v.x += (v.vx - v.x) * pas;
    v.y += (v.vy - v.y) * pas;
    const c = couleurs[v.ligne];
    ctx.beginPath();
    ctx.arc(X(v.x), Y(v.y), c ? u * 2.2 : u * 0.9, 0, 7);
    ctx.fillStyle = c ?? bus;
    ctx.fill();
    if (c) { ctx.lineWidth = u * 0.7; ctx.strokeStyle = bord; ctx.stroke(); }
  }
}
