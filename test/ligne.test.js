import test from 'node:test';
import assert from 'node:assert/strict';
import { creerLigne, SILENCE } from '../src/ligne.js';

const suite = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test('la carte est bien plus près du vrai tram que la dernière position reçue, et ne recule jamais', () => {
  for (const graine of [3, 11, 42, 77]) {
    const l = creerLigne({ hasard: suite(graine) });
    let avant = l.carte.u;
    for (let i = 0; i < 3600; i++) { l.avancer(1); assert.ok(l.carte.u >= avant, 'le tram affiché recule'); avant = l.carte.u; }
    const { s, recu, carte } = l.bilan;
    if (process.env.VOIR) console.log(graine, Math.round(recu / s), Math.round(carte / s));
    assert.ok(carte < recu / 2.5, `${Math.round(carte / s)} m contre ${Math.round(recu / s)} m`);
  }
});

test('données coupées : la carte continue, puis s’arrête après 4 minutes ; rétablies, elle se recale', () => {
  const l = creerLigne({ hasard: suite(5) });
  l.basculer();
  const { recu } = l, u = l.carte.u;
  l.avancer(120);
  assert.equal(l.recu, recu);
  assert.ok(l.carte.u > u + 300, 'la carte s’est figée trop tôt');
  l.avancer(SILENCE);
  const arret = l.carte.u;
  l.avancer(120);
  assert.equal(l.carte.u, arret, 'la carte invente encore');
  l.basculer();
  l.avancer(110);
  assert.notEqual(l.recu, recu);
  assert.ok(Math.abs(l.carte.u - l.reel.u) < 300);
});
