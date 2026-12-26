// La scène de la page TamTramBus : la caméra accompagne le tram de la carte. Chargée seulement quand on s'en approche.
import { calme } from './theatre.js';
import { filmer } from './regie.js';
import { creerScene, X } from './scene/ligne.js';

export function monter(canvas, suivi, etiquettes, abandon) {
  const suite = { c: [0, 0.2, -0.5], d: [0.16, 0.42, 1], l: 3.85, h: 1.9 };
  return filmer(canvas, {
    abandon, etiquettes, plans: { suite }, base: 'suite', creer: creerScene(suivi, calme),
    chaque(dt) { if (!calme) suivi.avancer(dt); const { carte, reel } = suivi.sim; suite.c[0] = X(carte.u) - 1.35 + Math.max(-1, Math.min(1.6, X(reel.u - carte.u) * 0.6)); },
  });
}
