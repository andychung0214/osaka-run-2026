// Source https://cdn.jsdelivr.net/npm/@webxr-input-profiles/assets@1.0/dist/profiles/generic-hand/left.glb
// MIT, see LICENSE-webxr.txt. Bake relaxed grip for offline playback.
const T = require("three"),
  fs = require("fs"),
  f = fs.readFileSync("work/left.glb"),
  len = f.readUInt32LE(12),
  g = JSON.parse(f.subarray(20, 20 + len)),
  bin = 28 + len;
function attr(i, C) {
  let a = g.accessors[i],
    v = g.bufferViews[a.bufferView];
  return new C(
    f.buffer,
    f.byteOffset + bin + (v.byteOffset || 0) + (a.byteOffset || 0),
    v.byteLength / C.BYTES_PER_ELEMENT,
  );
}
const pos = attr(0, Float32Array),
  joints = attr(3, Uint8Array),
  weights = attr(4, Float32Array),
  indices = attr(5, Uint16Array);
function point([x, y, z]) {
  return new T.Vector3(0.008 - z, 0.056 - y, -0.037 - x).multiplyScalar(3.08);
}
const pivots = g.skins[0].joints.map((i) => point(g.nodes[i].translation)),
  X = new T.Vector3(1, 0, 0),
  Z = new T.Vector3(0, 0, 1),
  out = [];
for (let i = 0; i < pos.length / 3; i++) {
  const sum = new T.Vector3();
  for (let h = i * 4; h < i * 4 + 4; h++) {
    if (!weights[h]) continue;
    const v = point(pos.subarray(3 * i, 3 * i + 3)),
      k = joints[h],
      base = k - (k % 5);
    for (let j = Math.max(k, base + 1); j <= base + 3; j++) {
      const angle =
        k >= 20
          ? [0, 0.36, 0.71, 0.27][j - base]
          : [0, -0.62, -1.18, -0.94 + base * 0.009][j - base];
      v.sub(pivots[j])
        .applyAxisAngle(k >= 20 ? Z : X, angle)
        .add(pivots[j]);
    }
    if (k < 20 && k % 5 !== 4)
      v.sub(pivots[base + 3])
        .applyAxisAngle(Z, [-0.21, -0.08, 0.016, 0.085][base / 5])
        .add(pivots[base + 3]);
    if (k <= 3) v.x += 0.013;
    sum.addScaledVector(v, weights[h]);
  }
  out.push(...sum.toArray().map((n) => +n.toFixed(5)));
}
console.log(new T.Box3().setFromArray(out));
fs.writeFileSync("hand.json", JSON.stringify([out, Array.from(indices)]));
