import test from 'node:test';
import assert from 'node:assert/strict';
import { creerGarage } from '../src/garage.js';

const passer = (g, s, voir = () => {}) => { for (let i = 0; i < s * 20; i++) { g.avancer(0.05); voir(); } };

test('les voitures passent toutes sur un pont, une par pont, et repartent', () => {
  const g = creerGarage({ hasard: () => 0.5 });
  for (let i = 0; i < 3; i++) g.ajouter();
  passer(g, 150, () => {
    const dedans = g.voitures.filter((v) => ['entre', 'monte', 'travail', 'descend', 'prete'].includes(v.etat)).map((v) => v.pont);
    assert.equal(new Set(dedans).size, dedans.length, 'deux voitures sur le même pont');
    assert.ok(g.voitures.filter((v) => v.etat === 'entre' || v.etat === 'sort').length <= 1, 'deux voitures manœuvrent ensemble');
  });
  assert.equal(g.voitures.length, 0);
});

test('débranché : cinq essais, puis recherche ; rebranché : tous les écrans se remettent à jour', () => {
  const g = creerGarage();
  g.basculer();
  passer(g, 2);
  assert.ok(g.postes.every((p) => p.etat === 'perdu'));
  passer(g, 40);
  assert.ok(g.postes.every((p) => p.etat === 'cherche'));
  assert.deepEqual(g.postes[0].vu.ponts.map((p) => p?.nom), ['Clio', 'Golf', '208'], 'la dernière image reste');
  assert.ok(g.ponts.every(Boolean), 'sans serveur, aucun pont ne se libère');
  g.ajouter();
  assert.equal(g.voitures.length, 3);
  g.basculer();
  passer(g, 4);
  assert.equal(g.serveur, 'marche');
  assert.ok(g.postes.every((p) => p.etat === 'ok'));
});
