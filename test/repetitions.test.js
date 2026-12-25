import test from 'node:test';
import assert from 'node:assert/strict';
import { compter, simuler, HZ } from '../src/repetitions.js';

// hasard reproductible
const de = (g) => () => ((g = (g * 1103515245 + 12345) % 2147483648) / 2147483648);

for (const ex of ['curl', 'developpe'])
  test(`${ex} : juste au moins 19 fois sur 20, jamais plus d'une répétition d'écart`, () => {
    const ecarts = [];
    for (let n = 4; n <= 12; n++) for (let g = 1; g <= 20; g++) ecarts.push(Math.abs(compter(simuler(ex, n, de(g * 97 + n)), HZ).reps - n));
    assert.ok(Math.max(...ecarts) <= 1);
    assert.ok(ecarts.filter((e) => !e).length >= ecarts.length * 0.95);
  });

test('presse : le poignet est immobile, rien à compter', () => {
  for (let g = 1; g <= 10; g++) assert.equal(compter(simuler('presse', 8, de(g)), HZ).reps, 0);
});
