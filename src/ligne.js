// Une ligne de tram simulée, sans affichage : le vrai tram, la dernière position reçue, et celle que la carte affiche.
// L'estimation suit les règles de la carte 3D de TamTramBus : partir du relevé à son heure de mesure, avancer à
// l'allure habituelle, marquer chaque station, rattraper en douceur sans jamais reculer, et se taire après 4 minutes.
export const STATION = 540; // m entre deux stations
export const SILENCE = 240; // s : au-delà, plus d'estimation
const ALLURE = 6.4, QUAI = 30, FEU = 12, MARQUE = 10, SAUT = 800; // l'allure compte les freinages et les feux

export function creerLigne({ hasard = Math.random } = {}) {
  const l = { t: 0, coupe: false, reel: { u: 0, v: 0, quai: true }, recu: null, carte: { u: 0 }, envois: [], receptions: 0, bilan: { s: 0, recu: 0, carte: 0 } };
  const gare = (u) => Math.floor(u / STATION) * STATION;
  let but = STATION, feu = null, allure = 10, attente = 15, prochain = 0; // le vrai tram
  let e = 0, eT = 0, eDepart = 0, eGare = 0, v = 0, tenu = 0, dGare = 0; // l'estimation, puis ce qui s'affiche

  function rouler(dt) {
    const r = l.reel;
    if ((attente -= dt) > 0) { r.v = 0; return; }
    r.quai = false;
    const cap = feu ?? but;
    r.v = Math.min(r.v + dt, allure, Math.sqrt(2 * Math.max(0, cap - r.u)) + 0.3);
    r.u = Math.min(cap, r.u + r.v * dt);
    if (r.u < cap - 0.05) return;
    r.v = 0;
    if (feu !== null) { feu = null; attente = 10 + hasard() * 45; return; }
    r.quai = true;
    but += STATION;
    attente = 12 + hasard() * 46;
    allure = 6 + hasard() * 8; // chaque trajet a son rythme : la carte ne le connaît pas
    feu = hasard() < 0.5 ? r.u + STATION * (0.3 + hasard() * 0.4) : null;
  }

  /** Un relevé arrive : l'estimation repart de là où était le tram, à l'heure de la mesure. */
  function recaler({ u, v: vitesse, ts }) {
    const g = Math.round(u / STATION) * STATION, quai = vitesse < 0.5 && Math.abs(u - g) < 35;
    e = quai ? g : u;
    eT = ts;
    eGare = quai ? g : gare(u);
    eDepart = vitesse < 0.5 ? ts + (quai ? QUAI : FEU) : ts;
  }
  function estimer() {
    for (const fin = Math.min(l.t, l.recu.ts + SILENCE); eT + 1 <= fin; eT++) {
      if (eT < eDepart) continue;
      e = Math.min(eGare + STATION, e + ALLURE);
      if (e === eGare + STATION) { eGare = e; eDepart = eT + 1 + QUAI; }
    }
  }
  function afficher(dt) {
    const c = l.carte, ecart = e - c.u;
    if (Math.abs(ecart) > SAUT) { c.u = e; v = 0; dGare = gare(e + 1); tenu = 0; return; }
    const vif = l.t < l.recu.ts + SILENCE, arret = dGare + STATION;
    const sien = !vif ? 0 : ecart > 0.02 || eT >= eDepart ? ALLURE : 0, rattrape = Math.min((1 - 0.75 ** dt) * ecart, 6 * dt);
    const pas = l.t < tenu ? 0 : Math.min(Math.max(0, sien * dt + rattrape), dt * Math.min(v + 1.2 * dt + 0.15, Math.sqrt(2.2 * Math.max(0, arret - c.u)) + 0.4));
    v = pas / dt;
    c.u = Math.min(arret, c.u + pas);
    if (c.u >= arret - 0.02) { dGare = arret; tenu = Math.max(l.t + MARQUE, eGare === arret ? eDepart : 0); }
  }

  function pas(dt) {
    l.t += dt;
    rouler(dt);
    if (l.t >= prochain) {
      prochain = l.t + 55 + hasard() * 20;
      l.envois.push({ u: l.reel.u + (hasard() - 0.5) * 16, v: l.reel.v, ts: l.t, arrive: l.t + 40, perdu: l.coupe });
    }
    while (l.envois[0]?.arrive <= l.t) { const r = l.envois.shift(); if (!r.perdu) { l.recu = r; l.receptions++; recaler(r); } }
    if (!l.recu) return;
    estimer();
    afficher(dt);
    if (l.coupe || l.t > l.recu.ts + 130) return; // le bilan ne compte que la marche normale
    const b = l.bilan;
    b.s += dt; b.recu += Math.abs(l.recu.u - l.reel.u) * dt; b.carte += Math.abs(l.carte.u - l.reel.u) * dt;
  }

  l.avancer = (dt) => { const n = Math.ceil(dt / 0.25); for (let i = 0; i < n; i++) pas(dt / n); };
  /** Coupe ou rétablit les données. Ce qui était en route se perd. */
  l.basculer = () => { l.coupe = !l.coupe; if (l.coupe) for (const x of l.envois) x.perdu = true; else prochain = l.t; };
  l.avancer(180);
  l.bilan = { s: 0, recu: 0, carte: 0 };
  return l;
}
