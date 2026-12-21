import { bodyShape } from "./body-shape.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { Bone, Vector3 } from "three";
import { complexion, attachEyes } from "./face.mjs";
const data = createRequire(import.meta.url)("./body14.json");
const skin = complexion(data),
  eye = [];
for (let i = 0; i < data.zone.length; i++) {
  const [x, y, z] = data.positions.slice(3 * i, 3 * i + 3);
  if (
    data.zone[i] === 0 &&
    z > 1100 &&
    Math.abs(x) > 120 &&
    Math.abs(x) < 540 &&
    Math.abs(y - 7250) < 320
  )
    eye.push(i);
}
function mean(color, side) {
  const list = eye.filter((i) => Math.sign(data.positions[3 * i]) === side);
  return list.reduce((sum, i) => sum + color[3 * i], 0) / list.length;
}
assert(Math.abs(mean(skin, -1) - mean(skin, 1)) < 3);
const head = new Bone(),
  pivot = new Vector3(...data.rest[2]);
const pose = attachEyes(head, pivot);
pose(2, 1, 1);
const eyes = head.children[0];
const p = eyes.geometry.attributes.position;
for (let i = 0; i < p.count; i++) {
  const x = p.getX(i);
  assert(Math.abs(Math.abs(x) - 0.031) <= 0.01501);
  assert(Math.abs(p.getY(i) - 0.7268) <= 0.00901);
}
head.position.set(0.025, 1.48, 0.05);
for (const angle of [-0.5, 0, 0.5]) {
  head.rotation.y = angle;
  head.updateMatrixWorld(true);
  const [a, b] = [-1, 1].map((side) =>
    eyes.localToWorld(new Vector3(side * 0.031, 0.7268, 0.133)),
  );
  assert(Math.abs(a.distanceTo(b) - 0.062) < 1e-6);
  assert(Math.abs(a.y - b.y) < 1e-6);
}
console.log(
  eye.length,
  "orbital skin samples and paired eyeball alignment passed",
);

// Fingers are already articulated in the body mesh. Check that jersey
// adjustments don't shear the hand through a vertex-position threshold.
const shaped = bodyShape(data);
let fingers = 0;
for (let i = 0; i < data.zone.length; i++) {
  if (
    ![5, 11].includes(data.joints[i * 4]) ||
    data.positions[i * 3 + 1] >= 2300
  )
    continue;
  fingers++;
  for (let j = 0; j < 3; j++)
    assert(
      Math.abs(
        shaped.positions[i * 3 + j] - data.positions[i * 3 + j] / 10000,
      ) < 1e-6,
    );
}
assert(fingers > 1000);
console.log(fingers, "finger and palm vertices preserve anatomical pose");
