import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
// Horizontal sections in metres, with a narrower heel and curved toe spring.
function shoeLayer(profile) {
  const xyz = [],
    idx = [],
    n = 32;
  profile.forEach(([height, width, len, center], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n,
        forward = Math.cos(a),
        k = j * n + i,
        next = j * n + ((i + 1) % n);
      const lift = 0.024 * Math.max(0, forward) ** 4;
      xyz.push(
        width * Math.sin(a) * (1 + 0.14 * forward + 0.17 * forward ** 2),
        height + lift,
        -center - len * forward,
      );
      if (j) idx.push(k - n, k, next, next, next - n, k - n);
    }
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
function details() {
  const strips = [];
  function strip(w, h, d, x, y, z, angle = 0) {
    const part = new T.BoxGeometry(w, h, d).rotateY(angle).translate(x, y, z);
    part.deleteAttribute("uv");
    strips.push(part);
  }
  for (let i = 0; i < 7; i++)
    strip(i < 3 ? 0.077 : 0.091, 0.006, 0.014, 0, -0.096, 0.03 - i * 0.026);
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++)
      strip(0.013, 0.007, 0.05, s * 0.028, -0.093, 0.017 - i * 0.036, 0.42 * s);
  return mergeGeometries(strips);
}
export function footwear(city, runnerCount) {
  const batches = [
    shoeLayer([
      [-0.07, 0.05, 0.134, 0.058],
      [-0.046, 0.064, 0.15, 0.061],
      [-0.018, 0.06, 0.131, 0.05],
      [0.013, 0.054, 0.084, 0.009],
      [0.025, 0.043, 0.052, -0.004],
    ]),
    shoeLayer([
      [-0.092, 0, 0, 0.05],
      [-0.092, 0.059, 0.148, 0.057],
      [-0.082, 0.066, 0.153, 0.057],
      [-0.057, 0.066, 0.154, 0.057],
      [-0.054, 0.061, 0.15, 0.057],
    ]),
    details(),
    new T.BoxGeometry(0.043, 0.02, 0.008).translate(0, -0.028, 0.089),
  ].map((geo, i) => {
    const b = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({
        roughness: i === 2 ? 0.94 : 0.68,
        side: T.DoubleSide,
      }),
      2 * runnerCount,
    );
    b.frustumCulled = false;
    b.castShadow = b.receiveShadow = true;
    city.add(b);
    return b;
  });
  const obj = new T.Object3D(),
    color = new T.Color();
  return {
    reset() {
      for (const b of batches) b.count = 0;
    },
    add(position, yaw, pitch, size, shoe, accent) {
      obj.position.copy(position);
      obj.rotation.set(pitch, yaw, 0, "YXZ");
      obj.scale.setScalar(size);
      obj.updateMatrix();
      const colors = [shoe, 0xf6f3de, 0x233348, accent];
      batches.forEach((b, i) => {
        b.setMatrixAt(b.count, obj.matrix);
        b.setColorAt(b.count++, color.set(colors[i]));
      });
    },
    finish() {
      for (const b of batches) {
        b.instanceMatrix.needsUpdate = true;
        if (b.instanceColor) b.instanceColor.needsUpdate = true;
      }
    },
  };
}
