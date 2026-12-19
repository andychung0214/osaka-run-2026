const assert = require("node:assert/strict");
const T = require("three");
require("esbuild").buildSync({
  entryPoints: ["footwear.js"],
  bundle: true,
  platform: "node",
  format: "cjs",
  external: ["three"],
  outfile: "work/footwear-test.cjs",
});
const { footwear } = require("./work/footwear-test.cjs");
for (const count of [10, 14, 18]) {
  const scene = new T.Scene(),
    pool = footwear(scene, count);
  for (let frame = 0; frame < 2; frame++) {
    pool.reset();
    for (let i = 0; i < count * 2; i++)
      pool.add(new T.Vector3(i, 0, frame), 0, 0, 1, 0xffffff, 0x113311);
    pool.finish();
    assert.equal(scene.children.length, 4);
    for (const batch of scene.children) {
      assert.equal(batch.count, count * 2);
      assert(batch.instanceMatrix.count >= batch.count);
      const m = new T.Matrix4();
      batch.getMatrixAt(batch.count - 1, m);
      assert.equal(m.elements[12], count * 2 - 1);
      assert.equal(m.elements[14], frame);
    }
  }
}
console.log("shoe capacity, positions and pool reuse passed");
