import assert from "node:assert/strict";
import { contactFrame } from "./contacts.mjs";
for (const standing of [true, false]) {
  for (const x of [0, 0.1, 0.58, 0.7, 2.4]) {
    const frame = contactFrame(),
      a = frame.add([0, 0, 0], 1),
      b = frame.add([x, 0, 0], 1, standing);
    frame.solve();
    for (const p of a.parts)
      for (const q of b.parts)
        assert(
          Math.hypot(a.x + p[0] - b.x - q[0], a.z + p[1] - b.z - q[1]) >=
            p[2] + q[2] - 1e-5,
        );
    if (x > 1) {
      assert.equal(a.x, 0);
      assert.equal(b.x, x);
      assert.equal(a.near.length, 0);
    } else {
      assert(a.near.includes(b) && b.near.includes(a));
      if (standing) assert(Math.abs(a.x) > Math.abs(b.x - x));
    }
    let called = 0;
    a.dress = () => called++;
    frame.dress();
    assert.equal(called, 1);
  }
}
console.log("runner and spectator contact tests passed");
