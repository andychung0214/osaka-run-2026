import assert from "node:assert/strict";
import { contactFrame, crowdMotion } from "./contacts.mjs";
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
for (let spacing of [0.4, 0.25, 0]) {
  const f = contactFrame(),
    p = Array.from({ length: 36 }, (_, i) =>
      f.add(
        [(i % 6) * spacing, Math.floor(i / 6) * spacing, i * 0.8],
        1,
        i % 6 === 0,
      ),
    );
  f.solve();
  let worst = 0,
    hits = 0;
  for (let [i, a] of p.entries())
    for (let b of p.slice(0, i)) {
      const overlap = Math.max(
        ...a.parts.flatMap((u) =>
          b.parts.map(
            (v) =>
              u[2] +
              v[2] -
              Math.hypot(a.x + u[0] - b.x - v[0], a.z + u[1] - b.z - v[1]),
          ),
        ),
      );
      worst = Math.max(worst, overlap);
      if (overlap > 0.001) hits++;
    }
  assert.equal(hits, 0);
  console.log({ spacing, worst, hits });
}
// Check a moving starting group with real mocap endpoints, including shoe contacts.
const { createRequire } = await import("node:module");
const clip = createRequire(import.meta.url)("./run13.json");
let maxDepth = 0;
const continuous = crowdMotion();
for (let t = 0; t < clip.samples.length; t++) {
  const frame = continuous(t / 60, t * 0.04);
  const actors = Array.from({ length: 24 }, (_, i) => {
    const row = clip.samples[(t + i * 7) % clip.samples.length];
    return frame.add(
      [(i % 6) * 0.61, Math.floor(i / 6) * 0.68, 0.06 * i],
      0.92 + 0.04 * (i % 4),
      false,
      (name) => {
        const n = clip.names.indexOf(name) * 3;
        assert(n >= 0);
        return row.slice(n, n + 3).map((x) => x / 10000);
      },
      i,
    );
  });
  frame.solve();
  for (const [i, a] of actors.entries())
    for (const b of actors.slice(0, i))
      for (const u of a.parts)
        for (const v of b.parts) {
          if (u[4] < v[3] || v[4] < u[3]) continue;
          const gap =
            Math.hypot(a.x + u[0] - b.x - v[0], a.z + u[1] - b.z - v[1]) -
            u[2] -
            v[2];
          maxDepth = Math.max(maxDepth, -gap);
        }
}
console.log(
  clip.samples.length,
  "mocap frames, worst penetration (m)",
  maxDepth,
);
assert(maxDepth < 0.001);

// A spectator hand crosses another hand between sampled poses.
const history = crowdMotion();
function crossing(t, m, x) {
  const f = history(t, m);
  const a = f.add([0, 0, 0], 1, true, null, "a", [[x, 0, 0.07, 1.73, 1.87]]);
  const b = f.add([0.94, 0, 0], 1, true, null, "b", [
    [-0.48, 0, 0.07, 1.73, 1.87],
  ]);
  f.solve();
  return [a.x, b.x];
}
assert.deepEqual(crossing(0, 0, 0.25), [0, 0.94]);
const between = crossing(0.06, 0.1, 0.67);
assert(Math.abs(between[0]) > 0.01);
const paused = crossing(0.06, 0.1, 0.67);
assert(Math.abs(paused[0] - between[0]) < 0.0001);
assert.deepEqual(crossing(240, 900, 0.67), [0, 0.94]);
console.log("intermediate contact, pause and seek passed");

const sweep = crowdMotion();
function wristTest(t, u) {
  const f = sweep(t, t);
  const a = f.add(
    [0, 0, 0],
    1,
    false,
    (n) => (n === "lwrist" ? [u, 2, 0] : [0, 1, 0]),
    "runner",
  );
  f.add([1, 0, 0], 1, true, null, "fan", [[-0.5, 0, 0.066, 1.94, 2.06]]);
  f.solve();
  return a;
}
wristTest(0, 0.24);
assert(Math.abs(wristTest(0.05, 0.76).x) > 0.01);
console.log("left wrist sweep passed");

const tunnel = crowdMotion();
function passBy(time, m, x, z) {
  const frame = tunnel(time, m);
  const a = frame.add([x, z, 0], 1, false, null, 1);
  const b = frame.add([-x, z, 0], 1, false, null, 2);
  frame.solve();
  return [a.x, b.x];
}
assert.deepEqual(passBy(0, 0, -0.48, 7), [-0.48, 0.48]);
const stopped = passBy(0.22, 0.5, 0.48, 6.5);
assert(stopped[1] - stopped[0] >= 0.7199);
assert.deepEqual(passBy(20, 900, 0.48, 0), [0.48, -0.48]);
console.log("continuous torso impact and seek reset passed");

const parallel = crowdMotion();
for (const time of [0, 0.1]) {
  const f = parallel(time, time);
  const a = f.add([0, 0, 0], 1, true, null, "a", [
    [0.2 + time * 4, 0, 0.06, 1.92, 2],
  ]);
  const b = f.add([1, 0, 0], 1, true, null, "b", [
    [-0.58 + time * 4, 0, 0.06, 1.92, 2],
  ]);
  f.solve();
  assert.deepEqual([a.x, b.x], [0, 1]);
}
console.log("parallel hand paths preserve spacing");

function verticalPass(end) {
  const step = crowdMotion();
  let a;
  for (const [time, h] of [
    [0, 1.82],
    [0.1, end],
  ]) {
    const f = step(time, time);
    a = f.add([0, 0, 0], 1, true, null, "a", [
      [0.5, 0, 0.06, h - 0.05, h + 0.05],
    ]);
    f.add([1, 0, 0], 1, true, null, "b", [[-0.5, 0, 0.06, 1.95, 2.05]]);
    f.solve();
  }
  return a.x;
}
assert(verticalPass(2.18) < -0.05);
assert.equal(verticalPass(1.89), 0);
console.log("vertical hand crossing and near miss passed");
