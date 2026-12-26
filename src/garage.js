// Le garage simulé, sans affichage : la page et la scène 3D lisent le même état. `avancer(dt)` le fait vivre.
// [voiture, travail, geste montré sur le pont, couleur, carrure]
export const MODELES = [
  ['Clio', '2 pneus avant', 'avant', '#c8372d', [1, 1, 1]], ['Golf', 'Géométrie', 'geometrie', '#3f8fcf', [1.03, 1, 1]], ['208', '4 pneus hiver', 'quatre', '#e9b51f', [1, 1, 1]],
  ['Yaris', 'Crevaison', 'une', '#eef0ee', [0.95, 1.03, 1]], ['Kangoo', 'Équilibrage', 'equilibre', '#5b8f63', [1.03, 1.16, 1.02]], ['Fiat 500', '4 pneus', 'quatre', '#8ec9c4', [0.88, 1.04, 0.96]],
];
const DUREES = { arrive: 2.6, entre: 3.4, monte: 2.4, descend: 2.2, sort: 4.4 }, ESSAI = 0.8, PLACES = 4;

export function creerGarage({ noter = () => {}, hasard = Math.random } = {}) {
  const g = { serveur: 'marche', voitures: [], ponts: [null, null, null], postes: ['Télé de l’atelier', 'PC d’accueil', 'Tablette'].map((nom, i) => ({ nom, retard: 0.15 + i * 0.4, etat: 'ok', essai: 0, h: 0, vu: null })) };
  let suivante = 0, demarrage = 0;
  const passer = (v, etat, d = DUREES[etat] ?? 1) => Object.assign(v, { etat, u: 0, d });
  const nouvelle = () => { const [nom, travail, geste, couleur, carrure] = MODELES[suivante++ % MODELES.length]; const v = { id: suivante, nom, travail, geste, couleur, carrure, pont: null }; g.voitures.push(v); return passer(v, 'arrive'); };

  g.file = () => g.voitures.filter((v) => v.pont === null);
  g.complet = () => g.file().length >= PLACES;
  g.ajouter = () => { if (g.serveur === 'marche' && !g.complet()) nouvelle(); };
  g.basculer = () => {
    if (g.serveur === 'coupe') { g.serveur = 'demarre'; demarrage = 1.8; noter('Raspberry Pi : rebranché, il redémarre.'); return; }
    g.serveur = 'coupe';
    noter('Raspberry Pi : débranché. Les écrans gardent leur dernière image.');
  };
  /** Le mécano a fini plus tôt. */
  g.liberer = (i) => { const v = g.ponts[i]; if (v?.etat === 'travail') v.u = 1; };

  g.avancer = (dt) => {
    if (g.serveur === 'demarre' && (demarrage -= dt) <= 0) { g.serveur = 'marche'; noter('Raspberry Pi : démarré, état relu sur le disque.'); }
    const marche = g.serveur === 'marche';
    for (const v of g.voitures) {
      v.u = Math.min(1, v.u + dt / v.d);
      if (v.u < 1) continue;
      if (v.etat === 'arrive') passer(v, 'file');
      else if (v.etat === 'entre') passer(v, 'monte');
      else if (v.etat === 'monte') passer(v, 'travail', 10 + hasard() * 7);
      else if (v.etat === 'travail') passer(v, 'descend');
      // le travail se finit sans serveur, mais c'est lui qui libère le pont
      else if (v.etat === 'descend' && marche) { passer(v, 'prete'); g.ponts[v.pont] = null; noter(`Pont ${v.pont + 1} libéré.`); }
    }
    g.voitures = g.voitures.filter((v) => v.etat !== 'sort' || v.u < 1);
    // la file va aux ponts libres, dans l'ordre d'arrivée
    if (marche) for (let i, v; (v = g.file()[0]) && (i = g.ponts.indexOf(null)) >= 0; ) { v.pont = i; g.ponts[i] = v; noter(`${v.nom}, ${v.travail.toLowerCase()} : pont ${i + 1}.`); }
    // une seule voiture manœuvre à la fois, et celle qui sort passe d'abord
    if (!g.voitures.some((v) => v.etat === 'entre' || v.etat === 'sort')) {
      const v = g.voitures.find((x) => x.etat === 'prete') ?? g.voitures.find((x) => x.etat === 'file' && x.pont !== null);
      if (v) passer(v, v.etat === 'prete' ? 'sort' : 'entre');
    }
    for (const p of g.postes) {
      p.h += dt;
      if (p.etat === 'ok') {
        if (marche) { p.h = 0; p.vu = { ponts: g.ponts.map((v) => v && { nom: v.nom, travail: v.travail }), file: g.file().map((v) => v.nom) }; }
        else if (p.h > p.retard) Object.assign(p, { etat: 'perdu', essai: 1, h: 0 });
      } else if (marche && p.h > 0.5 + p.retard) {
        if (p.etat === 'cherche') noter(`${p.nom} : serveur retrouvé, écran à jour.`);
        Object.assign(p, { etat: 'ok', h: 0 });
      } else if (!marche && p.etat === 'perdu' && p.h > ESSAI) {
        p.h = 0;
        if (++p.essai > 5) { p.etat = 'cherche'; noter(`${p.nom} : cinq essais ratés, recherche sur le réseau.`); }
      } else if (!marche && p.etat === 'cherche') p.h = 0;
    }
  };

  // à l'ouverture, deux ponts travaillent déjà et une voiture arrive
  [0.12, 0.5].forEach((u, i) => { const v = nouvelle(); passer(v, 'travail', 16); v.u = u; v.pont = i; g.ponts[i] = v; });
  nouvelle();
  g.avancer(0);
  return g;
}
