// La ligne de TamTramBus : trois voies côte à côte pour un même tram. Derrière, la dernière position reçue ;
// au milieu, le vrai ; devant, celui de la carte. Le décor se répète, et suit la caméra sans fin.
import * as THREE from 'three';
import lignes from '../lignes.json';
import { STATION } from '../ligne.js';
import { PI, C, mat, mt, lueur, metal, boite, bloc, tube, boule, groupe, tourner, figer, figerSurPlace, souffler, ombre, affiche, police, feuillage } from './outils.js';
import { SOL, aqueduc, pin, cypres } from './decor.js';
import { rame } from './index.js';
import { creerMilo } from './milo.js';

const PAS = 3.6, N = 6, TOUR = PAS * N, VOIE = 0.95, E = 0.8; // écart des stations, stations par tour de décor, écart des voies, échelle des trams
export const X = (u) => (u / STATION) * PAS;
const Z = { recu: -VOIE, reel: 0, carte: VOIE }, FOND = -4.6;
// six stations qui se suivent vraiment, sur chaque ligne
const GARES = {
  1: ['Place de l’Europe', 'Léon Blum', 'Antigone', 'Du Guesclin', 'Gare Saint-Roch', 'Comédie'],
  2: ['Nouveau Saint-Roch', 'Rondelet', 'Gare Saint-Roch', 'Comédie', 'Corum', 'Beaux-Arts'],
  3: ['Place Carnot', 'Gare Saint-Roch', 'Observatoire', 'Gambetta', 'Plan Cabanes', 'Les Arceaux'],
};
export const gare = (ligne, u) => GARES[ligne][((Math.round(u / STATION) % N) + N) % N];

/** Un immeuble du centre : pierre claire, volets, toit de tuiles, boutique au rez-de-chaussée. */
function immeuble(x, l, etages, ton, volet, vitre) {
  const h = 0.95 + etages * 0.72, g = groupe(x, SOL, FOND), n = Math.round(l / 0.62), p = l / n;
  g.add(boite(l, h, 1, mt('enduit', ton), 0, 0, 0, 0.01), bloc(l + 0.1, 0.07, 1.12, C.blanc, 0, h, 0), bloc(l + 0.04, 0.05, 1.04, C.blanc, 0, 0.88, 0));
  const toit = boite(l + 0.16, 0.09, 0.75, mt('beton', '#c8714a'), 0, 0, 0, 0.02);
  toit.rotation.x = 0.36; toit.position.set(0, h + 0.2, 0.27);
  g.add(toit, bloc(0.3, 0.5, 0.26, mt('enduit', ton), l * 0.28, h + 0.05, -0.1));
  for (let i = 0; i < n; i++) {
    const a = -l / 2 + (i + 0.5) * p;
    for (let j = 0; j < etages; j++) {
      const y = 1.04 + j * 0.72;
      g.add(bloc(0.25, 0.48, 0.02, vitre[(i * 3 + j * 5 + n) % 4 ? 0 : 1], a, y, 0.5), bloc(0.11, 0.48, 0.03, volet, a - 0.185, y, 0.51), bloc(0.11, 0.48, 0.03, volet, a + 0.185, y, 0.51), bloc(0.34, 0.03, 0.08, C.blanc, a, y - 0.035, 0.53));
    }
    g.add(boite(p * 0.74, 0.66, 0.03, vitre[1], a, 0.06, 0.5, 0.01), tourner(bloc(p * 0.82, 0.02, 0.34, i % 2 ? volet : C.blanc, 0, 0, 0), 0.4));
    g.children.at(-1).position.set(a, 0.75, 0.64);
  }
  return g;
}

/** Un tour de décor : les voies, les quais, l'aqueduc et une rue du centre. */
function tour(vitre, teinte) {
  const g = groupe(), herbe = mt('gazon', '#8aa65c'), rail = metal('#aab0b8', 0.35), noir = mat('#2a2e35', { roughness: 0.5 });
  g.add(bloc(TOUR, 0.4, 10, mt('enduit', C.terre), 0, SOL - 0.5, -0.4), bloc(TOUR, 0.1, 10.02, herbe, 0, SOL - 0.1, -0.4), bloc(TOUR, 0.03, 1.5, mt('dalles', '#d9cfbe'), 0, SOL, -3.1));
  for (const z of Object.values(Z)) {
    for (const d of [-0.105, 0.105]) g.add(bloc(TOUR, 0.03, 0.022, rail, 0, SOL, z + d));
    for (let i = 0; i < 72; i++) g.add(bloc(0.075, 0.014, 0.36, mt('beton', '#c9c3b6'), (i - 35.5) * (TOUR / 72), SOL, z));
    g.add(bloc(TOUR, 0.005, 0.005, C.noir, 0, SOL + 0.71, z));
  }
  for (let i = 0; i < N; i++) {
    const x = (i - N / 2 + 0.5) * PAS, m = x + PAS / 2;
    // les quais, et leur liseré à la couleur de la ligne
    for (const z of Object.values(Z)) g.add(boite(2.15, 0.075, 0.32, mt('dalles', '#e4ddcf'), x, SOL, z - 0.36, 0.012), bloc(2.15, 0.004, 0.035, teinte, x, SOL + 0.0755, z - 0.225));
    // l'abri et le mât, sur le quai du fond
    const q = groupe(x, SOL + 0.075, Z.recu - 0.4);
    for (const d of [-0.42, 0.42]) q.add(tube(0.014, 0.56, noir, d, 0, 0));
    q.add(boite(1.1, 0.03, 0.34, noir, 0, 0.56, 0.02, 0.01), bloc(0.82, 0.36, 0.008, mat('#bcd9e6', { transparent: true, opacity: 0.35, roughness: 0.1 }), 0, 0.14, -0.02), boite(0.5, 0.025, 0.12, mt('bois', C.boisClair), -0.1, 0.17, 0.05, 0.008));
    for (const d of [-0.52, 0.52]) q.add(tube(0.012, 0.98, noir, d, 0, -0.06));
    g.add(q);
    // entre deux stations : le poteau de la ligne aérienne et un lampadaire
    g.add(tube(0.022, 0.95, noir, m, SOL, -1.62), tourner(tube(0.011, 2.65, noir), PI / 2)); g.children.at(-1).position.set(m, SOL + 0.86, -0.29);
    for (const z of Object.values(Z)) g.add(bloc(0.008, 0.15, 0.008, noir, m, SOL + 0.71, z));
    g.add(tube(0.02, 1.25, noir, x + 1.35, SOL, -2.5), boule(0.075, lampe, x + 1.35, SOL + 1.3, -2.5));
  }
  // l'aqueduc sur la moitié du tour, puis la rue
  const a = figer(aqueduc());
  a.position.set(-5, 0, 5.75 + FOND);
  g.add(a);
  const tons = [['#f0dcb4', '#6f8fa3'], ['#e8c9a0', '#7d8f6b'], ['#f3e6cf', '#8a5f4d'], ['#edd2b8', '#5d7f95']];
  [[2.05, 1.9, 3], [4.25, 2.5, 2], [6.65, 2.3, 3], [8.95, 2.3, 2]].forEach(([x, l, n], i) => g.add(immeuble(x, l, n, ...tons[i], vitre)));
  for (const [x, z, s] of [[-10.35, -3.9, 0.95], [-7.9, -3.45, 0.7], [0.72, -3.7, 0.9], [-2.6, -3.5, 0.62]]) g.add(pin(x, z, s));
  for (const [x, z, s] of [[-9.6, -3.9, 0.7], [-5.3, -3.5, 0.6], [-4.8, -3.6, 0.45], [5.45, -3.6, 0.5], [10.3, -4, 0.8]]) g.add(cypres(x, z, s));
  for (let i = 0; i < 40; i++) g.add(feuillage(0.08 + (i % 3) * 0.025, ['#6f7f55', '#8a72c4', '#7d8f5c', '#a58ad6'][i % 4], -10.6 + i * 0.54, SOL + 0.05, 2.3 + ((i * 7) % 5) * 0.3));
  return figer(g);
}
const lampe = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd48a', emissiveIntensity: 0 });

/** `suivi` : la simulation, et la ligne choisie (1, 2 ou 3). */
export const creerScene = (suivi, immobile) => async ({ son = {} } = {}) => {
  const scene = new THREE.Scene(), oeufs = [], reperes = [0, 1, 2].map(() => new THREE.Vector3()), camera = new THREE.Vector3(0, 3, 12), { sim } = suivi;
  const teinte = new THREE.MeshStandardMaterial({ roughness: 0.5 }), vitre = ['#aebfc3', '#c9d6d6'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.15, emissive: '#ffcf85', emissiveIntensity: 0 }));
  const modele = tour(vitre, teinte);
  await souffler();
  const plaques = Array.from({ length: N }, (_, i) => affiche(1.0, 0.2, 512, (c, L, H) => {
    const { n, c: fond } = lignes.find((l) => l.n === suivi.ligne), nom = GARES[suivi.ligne][i];
    c.fillStyle = '#fdfcf8'; c.fillRect(0, 0, L, H);
    c.fillStyle = fond; c.beginPath(); c.arc(H * 0.55, H / 2, H * 0.34, 0, 7); c.fill();
    c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = police(H * 0.5, 800); c.fillText(n, H * 0.55, H * 0.55);
    c.textAlign = 'left'; c.fillStyle = '#1a2233'; c.font = police(H * 0.46, 700); c.fillText(nom, H * 1.08, H * 0.55, L - H * 1.25);
  }));
  // trois tours identiques, qui se relaient sous la caméra
  const tours = [-1, 0, 1].map((k) => {
    const g = k ? modele.clone() : modele;
    plaques.forEach((p, i) => { const q = p.clone(); q.position.set((i - N / 2 + 0.5) * PAS, SOL + 0.96, Z.recu - 0.44); g.add(q); });
    scene.add(g);
    return { g, k };
  });

  /* les trams : une rame dessinée par ligne, reprise sur les trois voies ; celle du fond est en plâtre, c'est un souvenir */
  const platre = new THREE.MeshStandardMaterial({ color: '#d5dbe3', roughness: 0.85 }), PLATRE = new THREE.Color('#d5dbe3'), ROUGE = new THREE.Color('#e08a80');
  const rames = new Map(), voies = Object.keys(Z).map(() => groupe());
  scene.add(...voies);
  let vue = null, nuitVue = 0;
  function peindre() {
    vue = suivi.ligne;
    if (!rames.has(vue)) {
      const r = rame(+vue);
      r.caisses.forEach((k, i) => k.position.set(0, 0, r.ecarts[i]));
      r.g.rotation.y = PI / 2;
      r.g.scale.setScalar(E);
      const memoire = r.g.clone();
      memoire.traverse((o) => { if (o.isMesh) o.material = platre; });
      rames.set(vue, { g: [memoire, r.g, r.g.clone()], cote: r.cote });
    }
    const { g, cote } = rames.get(vue);
    voies.forEach((v, i) => { v.clear(); v.add(g[i], ombres[i]); });
    cote.emissiveIntensity = 1.1 * nuitVue;
    teinte.color.set(lignes.find((l) => l.n === vue).c);
    for (const p of plaques) p.userData.anime(0, 0, performance.now());
  }
  const ombres = voies.map(() => ombre(2.5, 0.6, 0, 0, 0.012, 0.5));

  /* les relevés : une bille quitte le vrai tram à l'heure de la mesure, et n'arrive que 40 s plus tard */
  const billes = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 14), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false }));
    const pied = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.13, 36).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false }));
    scene.add(m, pied);
    return { m, pied };
  });
  const onde = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb238', transparent: true, toneMapped: false, depthWrite: false }));
  scene.add(onde);

  /* Milo voyage sur le toit du vrai tram */
  const milo = creerMilo(), pose = { pose: 'assis', sec: immobile }, w = new THREE.Vector3();
  milo.objet.scale.setScalar(0.5);
  scene.add(milo.objet);
  let regard = 0;

  const zones = Object.keys(Z).map((nom, i) => { const z = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 0.4)); z.userData = { nom, agir: () => son.cloche?.() }; oeufs.push(z); return { z, i }; });

  const soleil = new THREE.DirectionalLight('#ffe9c6', 3), ciel = new THREE.HemisphereLight('#eaf3ff', '#c9c08e', 1.4), halo = new THREE.PointLight('#ffc67a', 0, 9, 1.3);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  Object.assign(soleil.shadow.camera, { left: -9, right: 9, top: 5.5, bottom: -5, near: 1, far: 26 });
  soleil.shadow.normalBias = 0.03;
  soleil.shadow.radius = 4;
  scene.add(soleil, soleil.target, ciel, halo);
  const JOUR = { s: '#ffe9c6', si: 2.5, c1: '#eaf3ff', c2: '#c9c08e', ci: 1.1, e: 0.36 }, NUIT = { s: '#7f9cff', si: 0.6, c1: '#4660b8', c2: '#2a2650', ci: 0.8, e: 0.13 }, col = new THREE.Color();
  const nuit = (k) => {
    nuitVue = k;
    const n = (a) => JOUR[a] + (NUIT[a] - JOUR[a]) * k, mix = (c, a) => c.set(JOUR[a]).lerp(col.set(NUIT[a]), k);
    mix(soleil.color, 's'); mix(ciel.color, 'c1'); mix(ciel.groundColor, 'c2');
    soleil.intensity = n('si'); ciel.intensity = n('ci'); scene.environmentIntensity = n('e');
    lampe.emissiveIntensity = 2.6 * k; vitre[0].emissiveIntensity = 0.12 * k; vitre[1].emissiveIntensity = 1.2 * k; halo.intensity = 9 * k;
    for (const { cote } of rames.values()) cote.emissiveIntensity = 1.1 * k;
  };
  peindre();
  nuit(0);
  let vues = sim.receptions, eclat = 0, coupe = +sim.coupe;

  return {
    scene, oeufs, nuit, reperes,
    animer(t, dt, reel, pos) {
      if (pos) camera.copy(pos);
      if (vue !== suivi.ligne) peindre();
      const x = [X(sim.recu.u), X(sim.reel.u), X(sim.carte.u)];
      voies.forEach((v, i) => v.position.set(x[i], SOL + 0.03, Object.values(Z)[i]));
      const la = Math.round((x[2] - 1) / TOUR), ici = Math.round(x[2] / PAS) * PAS;
      for (const { g, k } of tours) g.position.x = (la + k) * TOUR + PAS / 2; // une station tombe toujours sur un multiple de PAS
      soleil.position.set(ici + 4.5, 8, 7.5); soleil.target.position.set(ici - 1, 0, -1);
      halo.position.set(x[2] - 0.5, 1.6, 1.9);
      zones.forEach(({ z, i }) => { z.position.copy(voies[i].position).y += 0.3; z.updateMatrixWorld(); });

      coupe = immobile ? +sim.coupe : THREE.MathUtils.damp(coupe, +sim.coupe, 5, dt);
      platre.color.copy(PLATRE).lerp(ROUGE, coupe);
      billes.forEach(({ m, pied }, i) => {
        const e = sim.envois[i], k = e ? (sim.t - e.ts) / 40 : 0, a = e?.perdu ? Math.max(0, 1 - k * 1.7) : 1;
        m.visible = pied.visible = !!e && a > 0;
        if (!m.visible) return;
        const u = e.perdu ? Math.min(k, 0.6) : k;
        m.position.set(X(e.u), SOL + 0.5 + Math.sin(u * PI) * 0.75, THREE.MathUtils.lerp(Z.reel, Z.recu, u));
        pied.position.set(X(e.u), SOL + 0.035, Z.reel);
        for (const q of [m, pied]) { q.material.color.set(e.perdu ? '#ff4b3e' : '#ffb238'); q.material.opacity = a; }
      });
      if (vues !== sim.receptions) { vues = sim.receptions; eclat = immobile ? 0 : 1; }
      eclat = Math.max(0, eclat - dt * 1.3);
      onde.visible = eclat > 0;
      onde.position.set(x[0], SOL + 0.05, Z.recu);
      onde.scale.set(1.2 + (1 - eclat) * 0.7, 1, 0.3 + (1 - eclat) * 0.5);
      onde.material.opacity = eclat;

      milo.objet.position.set(x[1] + 0.4, SOL + 0.03 + 0.43, Z.reel);
      milo.objet.rotation.y = PI / 2;
      w.copy(camera).sub(milo.objet.position);
      const vise = Math.max(-1.1, Math.min(1.1, Math.atan2(w.x, w.z) - PI / 2));
      regard = immobile ? vise : THREE.MathUtils.damp(regard, sim.reel.quai ? vise : 0, 4, dt);
      milo.animer(t, dt, Object.assign(pose, { lacet: regard, tangage: -0.05 }));

      reperes[0].set(x[0], SOL + 1.12, Z.recu);
      reperes[1].set(x[1], SOL + 0.8, Z.reel);
      reperes[2].set(x[2], SOL, Z.carte + 0.8);
    },
  };
};
