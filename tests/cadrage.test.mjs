import test from 'node:test';
import assert from 'node:assert/strict';
import { rectangleEntre, deplacerCadre, redimensionnerCadre, cadrerAuClavier, cadreEnPixels } from '../src/lib/cadrage.js';

test('le cadrage accepte les deux sens de tracé et reste dans la page', () => {
  assert.deepEqual(rectangleEntre({ x: 0.8, y: 1.2 }, { x: -0.2, y: 0.3 }), { x: 0, y: 0.3, w: 0.8, h: 0.7 });
  assert.deepEqual(deplacerCadre({ x: 0.2, y: 0.3, w: 0.5, h: 0.4 }, 2, -2), { x: 0.5, y: 0, w: 0.5, h: 0.4 });
  const cadre = redimensionnerCadre({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 'hg', { x: 0.9, y: 0.9 });
  assert.equal(cadre.x, 0.7);
  assert.equal(cadre.y, 0.7);
  assert.ok(cadre.w > 0 && cadre.h > 0);
});

test('le cadrage au clavier est borné et la conversion respecte la résolution du PDF', () => {
  assert.deepEqual(cadrerAuClavier({ x: 0, y: 0, w: 1, h: 1 }, 'ArrowRight'), { x: 0, y: 0, w: 1, h: 1 });
  const reduit = cadrerAuClavier({ x: 0.1, y: 0.2, w: 0.5, h: 0.4 }, 'ArrowLeft', true);
  assert.equal(reduit.w, 0.49);
  assert.deepEqual(cadreEnPixels({ x: 0.25, y: 0.2, w: 0.5, h: 0.4 }, 1600, 2400), { x: 400, y: 480, w: 800, h: 960 });
  const bord = cadreEnPixels({ x: 1, y: 1, w: 0.5, h: 0.5 }, 1600, 2400);
  assert.ok(bord.x + bord.w <= 1600 && bord.y + bord.h <= 2400);
});
