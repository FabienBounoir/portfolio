// Compteur de répétitions de Muscouns, porté du Swift (targets/watch/RepCounter.swift).
// Une mesure = 9 nombres : accélération (3), gravité (3), rotation (3).
const FS = 25, PERIODE = [0.75, 7], RESSEMBLE = 0.45, RATIO = 1.9, PAUSE = 2.6, SCORE_MIN = 1;
const SEUILS = [0.02, 0.02, 0.02, 0.03, 0.03, 0.03, 0.15, 0.15, 0.15, 0.02];
const mediane = (a) => a.sort((x, y) => x - y)[a.length >> 1];

export function compter(mesures, hz) {
  const vide = { reps: 0, sommets: [] };
  const pas = Math.max(1, Math.round(hz / FS)), n = Math.floor(mesures.length / pas);
  if (n <= 3 * FS) return vide;

  // Dix pistes lissées : les neuf mesures, plus la poussée verticale.
  const pistes = Array.from({ length: 10 }, (_, c) => {
    const x = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < pas; k++) {
        const m = mesures[i * pas + k];
        x[i] += (c < 9 ? m[c] : -(m[0] * m[3] + m[1] * m[4] + m[2] * m[5])) / pas;
      }
    }
    const lisser = (v) => v.map((_, i) => {
      const s = v.subarray(Math.max(0, i - 2), i + 3);
      return s.reduce((a, b) => a + b, 0) / s.length;
    });
    return lisser(lisser(x));
  });

  // Ressemblance de deux morceaux, ramenés à douze points, de -1 à 1.
  const pareil = (a, aFin, b, bFin) => {
    let meme = 0, force = 1e-6;
    const da = (aFin - a) / 12, db = (bFin - b) / 12;
    for (let c = 0; c < 9; c++) {
      const v = pistes[c], w = c < 6 ? 1 : 0.0625;
      let s = 0, xy = 0, xx = 0;
      for (let j = 0; j < 12; j++) {
        const x = v[a + Math.floor((j + 0.5) * da)], y = v[b + Math.floor((j + 0.5) * db)];
        s += x + y; xy += x * y; xx += x * x + y * y;
      }
      meme += w * (xy - (s * s) / 48);
      force += w * (xx - (s * s) / 24);
    }
    return (2 * meme) / force;
  };
  const autour = (a, b, h) => (h <= 1 || Math.min(a, b) < h || Math.max(a, b) + h >= n ? -1 : Math.min(pareil(a - h, a, b - h, b), pareil(a, a + h, b, b + h)));

  // Sommets séparés par des creux d'au moins `amp`.
  const sommets = (v, signe, amp) => {
    const out = [];
    let haut = -Infinity, bas = Infinity, ou = 0, monte = true;
    for (let i = 0; i < n; i++) {
      const y = v[i] * signe;
      if (monte) {
        if (y > haut) { haut = y; ou = i; } else if (haut - y > amp) { out.push(ou); monte = false; bas = y; }
      } else if (y < bas) bas = y;
      else if (y - bas > amp) { monte = true; haut = y; ou = i; }
    }
    return out;
  };

  let mieux = { score: 0, periode: 0 }, suite = [], tous = [];
  pistes.forEach((v, c) => {
    const ampleur = Math.max(...v) - Math.min(...v);
    for (let amp = SEUILS[c]; amp < ampleur; amp *= 1.4) for (const signe of [1, -1]) {
      const p = sommets(v, signe, amp);
      for (let i = 0, j; i + 2 < p.length; i = Math.max(j, i + 1)) {
        for (j = i + 1; j + 1 < p.length; j++) { // chaque écart doit être proche des précédents
          const proches = [];
          for (let k = Math.max(i, j - 4); k < j; k++) proches.push(p[k + 1] - p[k]);
          const g = (p[j + 1] - p[j]) / mediane(proches);
          if (g > RATIO || g < 1 / RATIO) break;
        }
        const ecarts = [];
        for (let k = i; k < j; k++) ecarts.push(p[k + 1] - p[k]);
        const periode = mediane(ecarts) / FS;
        if (j <= i + 1 || periode < PERIODE[0] || periode > PERIODE[1]) continue;
        let score = 0;
        for (let q = i; q < j - 1; q++) {
          const a = p[q], b = p[q + 1], milieu = (a + b) >> 1;
          // deux moitiés pareilles : c'étaient deux répétitions prises pour une
          score += ((b - a) / FS) * (pareil(a, b, b, p[q + 2]) - RESSEMBLE - 0.6 * Math.max(0, pareil(a, milieu, milieu, b) - 0.3));
        }
        if (score > mieux.score) { mieux = { score, periode }; suite = p.slice(i, j + 1); tous = p; }
      }
    }
  });
  if (mieux.score < SCORE_MIN) return vide;

  // Une pause avant la première ou la dernière répétition ne la fait pas oublier.
  const temps = mieux.periode * FS, h = Math.floor(temps * 0.45);
  for (let q; (q = tous.find((x) => x > suite.at(-1))) !== undefined && q - suite.at(-1) < PAUSE * temps && suite.slice(-3).some((x) => autour(q, x, h) > 0.3); ) suite.push(q);
  for (let q; (q = tous.findLast((x) => x < suite[0])) !== undefined && suite[0] - q < PAUSE * temps && suite.slice(0, 3).some((x) => autour(q, x, h) > 0.3); ) suite.unshift(q);
  // Les deux bouts diffèrent des autres : on a repéré la position de départ, vue une fois de trop.
  const bout = (i, j) => autour(suite[i], suite[j], Math.min(Math.abs(suite[j] - suite[i]) >> 1, Math.floor(temps * 0.75)));
  const l = suite.length - 1;
  return { reps: (bout(0, 1) + bout(l, l - 1)) / 2 < -0.1 ? l : l + 1, sommets: suite.map((x) => x / FS) };
}

export const HZ = 50;
/** Un poignet simulé : `reps` répétitions irrégulières, avec le bruit d'une vraie main. */
export function simuler(exercice, reps, hasard = Math.random) {
  const bruit = (a) => (hasard() + hasard() + hasard() - 1.5) * a, out = [];
  // les neuf mesures, puis le geste lui-même (angle, avancée) : il sert à animer la scène, le compteur ne le regarde pas
  const poser = (theta, vitesse, pousse, part = 0) => out.push([
    bruit(0.03) + pousse * Math.sin(theta), bruit(0.03) - pousse * Math.cos(theta), bruit(0.03),
    Math.sin(theta) + bruit(0.02), -Math.cos(theta) + bruit(0.02), bruit(0.03),
    bruit(0.12), bruit(0.12), vitesse + bruit(0.15), theta, part,
  ]);
  const attendre = (s, theta = 0.1) => { for (let i = 0; i < s * HZ; i++) poser(theta, 0, 0); };
  // Saisir l'haltère au sol, puis le reposer : le poignet vient d'une autre posture.
  const saisir = (sens) => {
    for (let i = 0; i < 0.9 * HZ; i++) {
      const u = i / HZ / 0.9, ou = u ** 3 * (10 - 15 * u + 6 * u * u), vit = (30 * u * u * (1 - u) ** 2) / 0.9;
      poser(0.1 - 1.4 * (sens > 0 ? 1 - ou : ou), 1.4 * vit * sens, 0);
    }
  };
  if (exercice === 'curl') saisir(1);
  if (exercice !== 'curl') attendre(1.5);
  for (let r = 0; r < reps; r++) {
    // Aller puis retour, chacun sans à-coup (trajectoire à secousse minimale), avec un court arrêt en bas.
    const d = 0.95 + 0.03 * r + (hasard() - 0.5) * 0.16;
    for (const sens of [1, -1]) for (let i = 0; i < d * HZ; i++) {
      const u = i / HZ / d, ou = u ** 3 * (10 - 15 * u + 6 * u * u);
      const vit = (30 * u * u * (1 - u) ** 2) / d, acc = (60 * u * (1 - u) * (1 - 2 * u)) / (d * d);
      const part = sens > 0 ? ou : 1 - ou;
      if (exercice === 'curl') poser(0.1 + 2.1 * part, 2.1 * vit * sens, 0, part);
      else if (exercice === 'developpe') poser(0.1 + 0.12 * part, 0.12 * vit * sens, 0.045 * acc * sens, part); // 45 cm de course, en g
      else poser(0.1, 0, 0, part); // presse à cuisses : le poignet ne bouge pas
    }
    attendre(0.15 + hasard() * 0.2);
  }
  if (exercice === 'curl') saisir(-1);
  attendre(1.2, exercice === 'curl' ? -1.3 : 0.1);
  return out;
}
