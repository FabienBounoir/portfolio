import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { creerMilo } from '../src/scene/milo.js';

test('Milo marche sans glisser : un pied posé reste où il est', () => {
  const milo = creerMilo(), w = new Vector3(), dt = 1 / 120;
  for (const vitesse of [0.3, 0.6, 1.15]) for (const [nom, bas] of [['avG3', 0.0365], ['avD3', 0.0365], ['arG4', 0.0265], ['arD4', 0.0265]]) {
    const os = milo.objet.getObjectByName(nom);
    let z = 0, avant, poses = 0, pire = 0, devant = -1;
    for (let i = 0; i < 480; i++) {
      milo.animer(0, dt, { pose: 'debout', vitesse });
      milo.objet.position.z = z += vitesse * dt;
      milo.objet.updateMatrixWorld(true);
      w.setFromMatrixPosition(os.matrixWorld);
      const pose = w.y < bas;
      if (i > 120 && pose && avant?.pose) { poses++; pire = Math.max(pire, Math.abs(w.z - avant.z) / dt); }
      if (i > 120) devant = Math.max(devant, w.z - z + 0.05); // le bout de la patte, 5 cm devant l'os
      avant = { z: w.z, pose };
    }
    assert.ok(poses > 60, `à ${vitesse} m/s, ${nom} touche le sol (${poses})`);
    assert.ok(!nom.startsWith('ar') || devant < 0.02, `à ${vitesse} m/s, ${nom} passe sous le ventre (${devant.toFixed(3)})`);
    assert.ok(pire < vitesse * 0.12, `à ${vitesse} m/s, ${nom} glisse à ${pire.toFixed(3)} m/s`);
  }
});
