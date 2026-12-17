import { knit } from "./fabric";
import * as T from "three";
// Cross sections along the local Y axis, with independent width, depth and forward offset.
export function loft(rows, n = 20) {
  const positions = [],
    uv = [],
    indices = [];
  rows.forEach(([y, w, d, z = 0], j) => {
    for (let k = 0; k <= n; k++) {
      const a = (k / n) * Math.PI * 2;
      positions.push(Math.sin(a) * w, y, Math.cos(a) * d + z);
      uv.push(k / n, j / (rows.length - 1));
      const i = positions.length / 3 - 1;
      if (k && j) indices.push(i - n - 2, i - n - 1, i, i - n - 2, i, i - 1);
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normal = geometry.attributes.normal;
  for (let i = 0; i < normal.count; i += n + 1) {
    const a = new T.Vector3()
      .fromBufferAttribute(normal, i)
      .add(new T.Vector3().fromBufferAttribute(normal, i + n))
      .normalize();
    for (const j of [i, i + n]) normal.setXYZ(j, a.x, a.y, a.z);
  }
  return geometry;
}
export function apparel(city) {
  const shirt = loft([
    [-0.02, 0.135, 0.108],
    [0.025, 0.186, 0.143],
    [0.095, 0.17, 0.13],
    [0.18, 0.156, 0.122, -0.015],
    [0.32, 0.185, 0.142, -0.039],
    [0.418, 0.218, 0.138, -0.061],
    [0.484, 0.225, 0.122, -0.075],
    [0.514, 0.186, 0.108, -0.077],
    [0.547, 0.086, 0.087, -0.081],
    [0.55, 0.068, 0.07, -0.081],
  ]);
  const thigh = loft(
    [
      [-0.54, 0.68, 0.7],
      [-0.44, 0.85, 0.88],
      [-0.24, 0.94, 0.96],
      [0.18, 1, 1],
      [0.44, 0.91, 0.94],
      [0.52, 0.56, 0.61],
    ],
    12,
  );
  const calf = loft(
    [
      [-0.54, 0.56, 0.62],
      [-0.37, 0.54, 0.64],
      [-0.16, 0.72, 0.9],
      [0.12, 0.95, 1.14],
      [0.29, 0.98, 1.08],
      [0.49, 0.77, 0.9],
      [0.55, 0.55, 0.58],
    ],
    12,
  );
  // Woven panels around each side, vertical creases along the hem.
  const tone = [],
    p = shirt.attributes.position;
  for (let i = 0; i < shirt.attributes.uv.count; i++) {
    const u = shirt.attributes.uv.getX(i),
      v = shirt.attributes.uv.getY(i);
    const ridge = Math.sin(2 * Math.PI * (u * 7 + 0.12 * Math.sin(6 * v)));
    p.setZ(i, p.getZ(i) + ridge * 0.007 * Math.sin(v * Math.PI));
    const panel = Math.abs(Math.cos(2 * Math.PI * u)) < 0.34;
    const tint =
      (panel ? 0.53 : 1) * (0.78 + 0.21 * v + 0.12 * ridge * (1 - v));
    tone.push(tint, tint, tint);
  }
  shirt.computeVertexNormals();
  shirt.setAttribute("color", new T.Float32BufferAttribute(tone, 3));
  const cloth = knit();
  const batches = [shirt, thigh, calf, thigh, calf, thigh].map((geo, i) => {
    const b = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({
        vertexColors: i === 0,
        roughness: 0.84,
        ...(i === 0 || i === 5 ? cloth : {}),
        side: T.DoubleSide,
      }),
      i ? 380 : 90,
    );
    b.frustumCulled = false;
    b.castShadow = b.receiveShadow = true;
    city.add(b);
    return b;
  });
  const obj = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    color = new T.Color();
  function send(i, c) {
    const b = batches[i];
    if (b.count >= b.instanceMatrix.count)
      throw Error("Runner geometry capacity");
    obj.updateMatrix();
    b.setMatrixAt(b.count, obj.matrix);
    b.setColorAt(b.count++, color.set(c));
  }
  return {
    reset() {
      for (const b of batches) b.count = 0;
    },
    torso(p, angle, size, c, width, roll, lean) {
      obj.position.copy(p);
      obj.rotation.set(lean, angle, roll, "YXZ");
      obj.scale.set(size * width, size * 1.043, size);
      send(0, c);
    },
    limb(i, top, base, w, c) {
      obj.position.lerpVectors(top, base, 0.5);
      obj.quaternion.setFromUnitVectors(up, top.clone().sub(base).normalize());
      obj.scale.set(w, top.distanceTo(base), w);
      send(i, c);
    },
    finish() {
      for (const b of batches) {
        b.instanceMatrix.needsUpdate = true;
        if (b.instanceColor) b.instanceColor.needsUpdate = true;
      }
    },
  };
}
export function footShadows(city) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d"),
    gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "#10121bd9");
  gradient.addColorStop(0.58, "#11172855");
  gradient.addColorStop(1, "#11172800");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const shadow = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
    300,
  );
  shadow.frustumCulled = false;
  city.add(shadow);
  const node = new T.Object3D();
  return {
    reset() {
      shadow.count = 0;
    },
    add(x, z, w, d, a) {
      node.position.set(x, 0.055, z);
      node.scale.set(w, 1, d);
      node.rotation.y = a;
      node.updateMatrix();
      shadow.setMatrixAt(shadow.count++, node.matrix);
    },
    finish() {
      shadow.instanceMatrix.needsUpdate = true;
    },
  };
}
