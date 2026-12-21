import { bodyShape } from "./body-shape.mjs";
import assert from "node:assert/strict";
import {
  Vector3,
  Quaternion,
  BufferGeometry,
  Float32BufferAttribute,
} from "three";
import { pattern, jersey } from "./jersey.mjs";
import { createRequire } from "node:module";
const data = createRequire(import.meta.url)("./body14.json");
const { positions } = bodyShape(data);
const g = new BufferGeometry();
g.setAttribute("position", new Float32BufferAttribute(positions, 3));
g.setIndex(data.indices);
g.computeVertexNormals();
const cut = pattern(positions, data, g.attributes.normal.array);
assert(cut.faces.length > 500);
for (const face of cut.faces)
  assert.equal(new Set(face.map((i) => cut.nodes[i].zone)).size, 1);
console.log(cut.faces.length, "area constraints");
assert(cut.bends.length > 100);
for (const [a, b] of cut.bends)
  assert.equal(cut.nodes[a].zone, cut.nodes[b].zone);
console.log(cut.bends.length, "bend constraints");
const bones = data.rest.map((p) => ({
  position: new Vector3(...p),
  quaternion: new Quaternion(),
}));
const out = new Float32Array(positions.length);
const base = new Float32Array(out.length);
const cloth = jersey(cut);
const covered = new Set(cut.nodes.flatMap((n) => n.indices));
data.zone.forEach((z, i) => {
  if (z === 1 || z === 2) assert(covered.has(i * 3));
});
for (let i = 0; i < 120; i++) {
  bones[3].quaternion.setFromAxisAngle(new Vector3(1, 0, 0), Math.sin(i * 0.1));
  cloth.step(i / 60, bones, out, base);
  for (const node of cut.nodes) {
    assert(node.indices.length > 0);
    const shift = new Vector3().fromArray(out, node.indices[0]);
    assert(shift.length() <= 0.0223);
    const lining = new Vector3().fromArray(base, node.indices[0]);
    assert(lining.length() <= 0.006);
    const n = new Vector3();
    for (const [id, weight] of node.bind)
      n.addScaledVector(
        node.normal.clone().applyQuaternion(bones[id].quaternion),
        weight,
      );
    n.normalize();
    const gap = shift.clone().sub(lining);
    const depth = gap.dot(n);
    assert(depth >= (node.zone === 2 ? 0.00449 : 0.00499));
    assert(
      gap.addScaledVector(n, -depth).length() <=
        (node.zone === 2 ? 0.00601 : 0.00901),
    );
    for (const idx of node.indices)
      assert(shift.equals(new Vector3().fromArray(out, idx)));
  }
}
const end = out.slice();
assert.equal(cloth.step(119 / 60, bones, out), false);
assert.deepEqual(out, end);
cloth.step(0, bones, out);
assert.notDeepEqual(out, end);
const first = out.slice();
cloth.reset();
cloth.step(0, bones, out);
assert.deepEqual(first, out);
bones[4].position.set(0.12, 0.16, 0);
bones[5].position.set(0.12, 0.42, 0);
cloth.reset();
cloth.step(0, bones, out);
assert(
  cut.nodes.some(
    (n) =>
      !n.weights.has(4) &&
      !n.weights.has(5) &&
      n.indices.some((i) => Math.abs(first[i] - out[i]) > 0.001),
  ),
);
console.log(
  cut.nodes.length,
  cut.edges.length,
  "garment coverage, contact, seams, pause & seek passed",
);

cloth.reset();
cloth.step(0, bones, out, base);
const alone = out.slice();
cloth.reset();
cloth.step(0, bones, out, base, [
  {
    start: new Vector3(0, 0, 0.14),
    axis: new Vector3(0, 1, 0),
    len: 1,
    radius: 0.08,
  },
]);
assert.notDeepEqual(alone, out);
console.log("layer separation and neighboring arm contact passed");

const reference = jersey(cut),
  sampled = jersey(cut);
const expected = out.slice();
bones[4].position.x = 0.08;
for (const sim of [reference, sampled]) sim.step(0, bones, out, base);
for (let j = 1; j <= 3; j++) {
  bones[4].position.x = 0.08 + 0.03 * j;
  reference.step(j / 30, bones, expected, base);
}
sampled.step(0.1, bones, out, base);
assert(out.every((x, i) => Math.abs(x - expected[i]) < 1e-6));
console.log("100ms skipped frame matches three 30Hz steps");

function forearmAt(x, key) {
  return {
    key,
    start: new Vector3(x, 0, 0.152),
    axis: new Vector3(0, 1, 0),
    len: 1,
    radius: 0.075,
  };
}
sampled.reset();
reference.reset();
for (const sim of [reference, sampled])
  sim.step(0, bones, out, base, [forearmAt(-0.23, "a"), forearmAt(0.85, "b")]);
for (let j = 1; j <= 3; j++)
  reference.step(j / 30, bones, expected, base, [
    forearmAt(0.85, "b"),
    forearmAt(-0.23 + 0.14 * j, "a"),
  ]);
sampled.step(0.1, bones, out, base, [
  forearmAt(0.85, "b"),
  forearmAt(0.19, "a"),
]);
assert(out.every((x, i) => Math.abs(x - expected[i]) < 1e-6));
console.log("moving neighbor contacts match 30Hz under reordered actors");

function fit(amount) {
  sampled.setShape(amount);
  for (let i = 0; i < 5; i++) {
    bones[3].quaternion.setFromAxisAngle(new Vector3(1, 0, 0), i * 0.115);
    sampled.step(i / 30, bones, out, base);
  }
  assert(out.every(Number.isFinite));
  return out.slice();
}
const slim = fit(-0.075);
assert(fit(0.075).some((x, i) => Math.abs(x - slim[i]) > 1e-6));
assert.deepEqual(fit(-0.075), slim);
console.log("garment shape and reuse passed");
