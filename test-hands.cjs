const assert = require("node:assert/strict");
const T = require("three"),
  hand = require("./hand.json");
require("esbuild").buildSync({
  entryPoints: ["forearm.js"],
  platform: "node",
  bundle: true,
  outfile: "work/hand23.cjs",
  external: ["three"],
});
const { forearm } = require("./work/hand23.cjs");
const palm = new T.BufferGeometry();
palm.setAttribute("position", new T.Float32BufferAttribute(hand[0], 3));
palm.setIndex(hand[1]);
palm.computeVertexNormals();
for (const side of [-1, 1]) {
  const { mesh, thumb } = forearm(
    new T.CylinderGeometry(0.1, 0.17, 0.8, 16, 12).translate(0, -0.4, 0),
    palm,
    side,
  );
  const { skinWeight: w, skinIndex: id } = mesh.geometry.attributes;
  assert.equal(mesh.skeleton.bones[6], thumb);
  let n = 0;
  for (let i = 0; i < w.count; i++) {
    const weights = new T.Vector4().fromBufferAttribute(w, i).toArray();
    assert(weights.every((x) => x >= -1e-6));
    assert(Math.abs(weights.reduce((a, b) => a + b, 0) - 1) < 1e-6);
    if (id.getZ(i) === 6 && w.getZ(i) > 0.1) n++;
  }
  assert(n > 8);
  for (const attr of ["position", "normal"]) {
    const delta = mesh.geometry.morphAttributes[attr][0].array;
    assert(delta.every(Number.isFinite));
    assert(delta.some((n) => Math.abs(n) > 0.001));
  }
  console.log(side, n, "thumb vertices with over 10% influence");
}
