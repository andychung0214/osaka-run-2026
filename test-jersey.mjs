import assert from "node:assert/strict";
import { jersey } from "./jersey.mjs";
const cloth = jersey();
for (let i = 0; i < 240; i++) {
  const t = i / 60;
  cloth.step(t, 0.92 + 0.04 * Math.sin(t * 17), 0.08 * Math.cos(8 * t));
  assert(
    cloth.offset.every(
      (x) => Number.isFinite(x) && x >= -0.00601 && x <= 0.02201,
    ),
  );
}
assert.equal(cloth.offset.length, 36);
assert.notDeepEqual(cloth.offset.slice(0, 12), cloth.offset.slice(24));
const paused = cloth.offset.slice();
cloth.step(239 / 60, 0.9, 0);
assert.deepEqual(paused, cloth.offset);
cloth.step(0, 0.9, 0);
assert(cloth.offset.every((x) => x === 0));
console.log("Jersey motion, pause and seek passed");
