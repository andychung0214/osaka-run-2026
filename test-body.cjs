const assert = require("node:assert/strict"),
  mesh = require("./body14.json");
const n = mesh.positions.length / 3;
assert.equal(mesh.zone.length, n);
assert.equal(mesh.skin.length, 3 * n);
assert.equal(mesh.joints.length, n * 4);
assert.equal(mesh.rest.length, 15);
assert(mesh.indices.every((i) => i >= 0 && i < n));
assert(mesh.joints.every((j) => j >= 0 && j < mesh.rest.length));
let blends = 0;
for (let i = 0; i < n; i++) {
  const w = mesh.weights.slice(i * 4, i * 4 + 4);
  assert(Math.abs(w.reduce((a, b) => a + b) - 10000) <= 2);
  if (w[1] > 0) blends++;
}
assert(blends > 500);
console.log(n, "vertices", blends, "with multiple weights");
