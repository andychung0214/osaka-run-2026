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
const positions = data.positions.map((n) => n / 10000);
const g = new BufferGeometry();
g.setAttribute("position", new Float32BufferAttribute(positions, 3));
g.setIndex(data.indices);
g.computeVertexNormals();
const cut = pattern(positions, data, g.attributes.normal.array);
const bones = data.rest.map((p) => ({
  position: new Vector3(...p),
  quaternion: new Quaternion(),
}));
const out = new Float32Array(positions.length);
const cloth = jersey(cut);
const covered = new Set(cut.nodes.flatMap((n) => n.indices));
data.zone.forEach((z, i) => {
  if (z === 1 || z === 2) assert(covered.has(i * 3));
});
for (let i = 0; i < 120; i++) {
  bones[3].quaternion.setFromAxisAngle(new Vector3(1, 0, 0), Math.sin(i * 0.1));
  cloth.step(i / 60, bones, out);
  for (const node of cut.nodes) {
    const shift = new Vector3().fromArray(out, node.indices[0]);
    assert(shift.length() <= 0.0223);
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
