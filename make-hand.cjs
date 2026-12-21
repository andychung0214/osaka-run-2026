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
const pivots = g.skins[0].joints.map((i) => point(g.nodes[i].translation));
// Bake a relaxed shape for ambient occlusion. Retain the registered pivots
// and four weights per vertex so motion keeps all distal joints articulated.
const q = pivots.map(() => new T.Quaternion());
const posed = pivots.map((p) => p.clone());
for (let digit = 0; digit < 5; digit++) {
  const base = 5 * digit;
  for (let j = 3; j > 0; j--) {
    const k = base + j;
    const axis = pivots[k - 1].clone().sub(pivots[k]).normalize();
    const angle = [0, 2.68, 2.12, 1.04][j] + (0.12 - 0.052 * digit);
    const direction =
      digit === 4
        ? [
            [0, 0, 0],
            [-0.7, 0.55, -0.42],
            [0.05, 0.69, -0.72],
            [0.56, 0.78, -0.235],
          ][j]
        : [-0.02 * digit, Math.cos(angle), -Math.sin(angle)];
    const target = new T.Vector3(...direction).normalize();
    // Use incremental rotations to avoid twisting the nail when the
    // distal phalanx curls past 90 degrees.
    const previous = j === 3 ? new T.Quaternion() : q[k + 1];
    q[k]
      .setFromUnitVectors(axis.applyQuaternion(previous), target)
      .multiply(previous);
    posed[k - 1]
      .copy(posed[k])
      .addScaledVector(target, pivots[k - 1].distanceTo(pivots[k]));
  }
}
const out = [];
const rounded = (v) => v.toArray().map((n) => +n.toFixed(5));
for (let i = 0; i < pos.length / 3; i++) {
  const sum = new T.Vector3();
  for (let h = i * 4; h < i * 4 + 4; h++) {
    if (!weights[h]) continue;
    const k = joints[h];
    const p = point(pos.subarray(i * 3, i * 3 + 3))
      .sub(pivots[k])
      .applyQuaternion(q[k])
      .add(posed[k]);
    // Preserve the webbing where the low-poly mesh thins at bent joints.
    if (k < 20 && k % 5 !== 4) {
      const root = posed[5 * Math.floor(k / 5) + 3];
      const blend = T.MathUtils.smoothstep(p.y, root.y - 0.06, root.y + 0.03);
      p.x += (p.x - root.x) * blend * 0.19;
      p.x += (0.006 - 0.003 * Math.floor(k / 5)) * blend;
    }
    sum.addScaledVector(p, weights[h]);
  }
  out.push(...rounded(sum));
}
fs.writeFileSync(
  "hand.json",
  JSON.stringify({
    position: out,
    index: Array.from(indices),
    joints: Array.from(joints),
    weights: Array.from(weights, (n) => +n.toFixed(5)),
    pivots: posed.map(rounded),
  }),
);
