const assert = require("node:assert/strict");
const T = require("three"),
  hand = require("./hand.json");
require("esbuild").buildSync({
  entryPoints: ["forearm.js"],
  platform: "node",
  bundle: true,
  outfile: "work/hand24.cjs",
  external: ["three"],
});
const { forearm } = require("./work/hand24.cjs");
assert.equal(hand.pivots.length, 25);
assert.equal(hand.position.length / 3, hand.weights.length / 4);
assert.equal(hand.weights.length, hand.joints.length);
assert(hand.index.every((i) => i >= 0 && i < hand.position.length / 3));
const traces = [];
for (const side of [-1, 1]) {
  const shaft = new T.CylinderGeometry(0.1, 0.17, 0.8, 16, 12).translate(
    0,
    -0.4,
    0,
  );
  const { mesh, wrist, articulate } = forearm(shaft, hand, side);
  const { skinWeight: w, skinIndex: id } = mesh.geometry.attributes;
  const bones = mesh.skeleton.bones;
  assert.equal(bones.length, 26);
  assert.equal(bones[25], wrist);
  const digits = new Set();
  for (let i = 0; i < w.count; i++) {
    const weights = new T.Vector4().fromBufferAttribute(w, i).toArray();
    assert(weights.every((x) => x >= -1e-6));
    assert(Math.abs(weights.reduce((a, b) => a + b, 0) - 1) < 1e-6);
    if (i >= shaft.attributes.position.count) {
      const indices = new T.Vector4().fromBufferAttribute(id, i).toArray();
      indices.forEach((index, j) => {
        assert.equal(
          index,
          hand.joints[4 * (i - shaft.attributes.position.count) + j] + 1,
        );
        if (weights[j] > 0.5) digits.add(index);
      });
    }
  }
  assert(digits.size >= 19);
  for (const attr of ["position", "normal"]) {
    const delta = mesh.geometry.morphAttributes[attr][0].array;
    assert(delta.every(Number.isFinite));
    assert(delta.some((n) => Math.abs(n) > 0.001));
  }
  const trace = [];
  for (let i = 0; i < 45; i++) {
    articulate((i * Math.PI) / 22, 0);
    mesh.updateMatrixWorld(true);
    const tips = [1, 6, 11, 16, 21].map((j) =>
      bones[j].getWorldPosition(new T.Vector3()),
    );
    assert(tips[4].x * side < 0);
    assert(tips[0].x * side > 0);
    trace.push(tips);
    // The gap from thumb to index is anatomical and independent of the wrist angle.
    for (let j = 1; j <= 24; j++) {
      const b = bones[j];
      assert(
        Math.abs(
          b
            .getWorldPosition(new T.Vector3())
            .distanceTo(b.parent.getWorldPosition(new T.Vector3())) -
            b.position.length(),
        ) < 1e-5,
      );
    }
  }
  for (let j = 0; j < 5; j++) {
    assert(trace[0][j].distanceTo(trace[44][j]) < 1e-6);
    assert(trace.some((frame) => frame[j].distanceTo(trace[0][j]) > 0.004));
  }
  traces.push(trace);
}
for (let i = 0; i < 22; i++) {
  for (let j = 0; j < 5; j++) {
    const mirrored = traces[0][i][j].clone();
    mirrored.x *= -1;
    assert(mirrored.distanceTo(traces[1][i + 22][j]) < 0.0001);
  }
}
console.log(
  "25 hand joints per side, 44-frame motion, mirrored fingertips, bone lengths, skinning and arm morph passed",
);
