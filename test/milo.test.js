import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { creerMilo } from '../src/scene/milo.js';

test('Milo marche sans glisser : un pied posé reste où il est', () => {
  const milo = creerMilo(), os = milo.objet.children.find((c) => c.isSkinnedMesh).skeleton.bones, w = new Vector3(), dt = 1 / 120;
  for (const vitesse of [0.3, 0.6, 1.15]) for (const pied of [7, 10]) { // poignets avant gauche et droit
    let z = 0, avant, poses = 0, pire = 0;
    for (let i = 0; i < 480; i++) {
      milo.animer(0, dt, { pose: 'debout', vitesse });
      milo.objet.position.z = z += vitesse * dt;
      milo.objet.updateMatrixWorld(true);
      w.setFromMatrixPosition(os[pied].matrixWorld);
      const pose = w.y < 0.0365;
      if (i > 120 && pose && avant?.pose) { poses++; pire = Math.max(pire, Math.abs(w.z - avant.z) / dt); }
      avant = { z: w.z, pose };
    }
    assert.ok(poses > 60, `à ${vitesse} m/s, le pied touche le sol (${poses})`);
    assert.ok(pire < vitesse * 0.12, `à ${vitesse} m/s, le pied glisse à ${pire.toFixed(3)} m/s`);
  }
});
