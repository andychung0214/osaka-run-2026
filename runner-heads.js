import * as T from "three";
import { loft } from "./anatomy";

// In the running pose the head joint sits behind the jaw. The same local
// offset is used by both detail levels so the cap stays put during a swap.
export function runnerHeads(city, capacity) {
  function pool(name, rows) {
    const geometry = loft(rows, 24);
    const batch = new T.InstancedMesh(
      geometry,
      new T.MeshStandardMaterial({ roughness: 0.85 }),
      capacity,
    );
    batch.name = name;
    batch.frustumCulled = false;
    batch.castShadow = batch.receiveShadow = true;
    city.add(batch);
    return batch;
  }
  const skull = pool("runner-face", [
    [-0.094, 0.008, 0.009, -0.099],
    [-0.082, 0.039, 0.045, -0.083],
    [-0.044, 0.059, 0.073, -0.066],
    [0.005, 0.075, 0.093, -0.04],
    [0.049, 0.079, 0.097, -0.036],
    [0.087, 0.075, 0.09, -0.034],
    [0.124, 0.056, 0.067, -0.038],
    [0.15, 0.008, 0.012, -0.04],
  ]);
  const crown = pool("runner-cap", [
    [0.049, 0.082, 0.1, -0.043],
    [0.06, 0.089, 0.109, -0.043],
    [0.09, 0.089, 0.109, -0.043],
    [0.116, 0.081, 0.101, -0.043],
    [0.141, 0.06, 0.077, -0.043],
    [0.154, 0.033, 0.045, -0.043],
    [0.161, 0.001, 0.001, -0.043],
  ]);
  const tape = pool("runner-band", [
    [0.047, 0.078, 0.097, -0.043],
    [0.052, 0.09, 0.109, -0.043],
    [0.067, 0.09, 0.111, -0.043],
    [0.07, 0.083, 0.103, -0.043],
  ]);
  const pools = [skull, crown, tape],
    at = new T.Object3D(),
    tint = new T.Color();
  function add(batch, col) {
    batch.setMatrixAt(batch.count, at.matrix);
    batch.setColorAt(batch.count++, tint.set(col));
  }
  return {
    reset() {
      for (const b of pools) b.count = 0;
    },
    draw(position, angle, size, near, cap, band, skin, shirt, shorts) {
      at.position.copy(position);
      at.rotation.y = angle;
      at.scale.setScalar(size);
      at.updateMatrix();
      if (!near) add(skull, skin);
      if (cap) add(crown, shorts);
      if (cap || band) add(tape, shirt);
    },
    finish() {
      for (const b of pools) {
        b.instanceMatrix.needsUpdate = true;
        if (b.instanceColor) b.instanceColor.needsUpdate = true;
      }
    },
  };
}
