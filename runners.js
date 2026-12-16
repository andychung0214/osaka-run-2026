import * as T from "three";
export function runners(city) {
  const batch = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 7),
    new T.MeshStandardMaterial({ roughness: 0.84 }),
    1600,
  );
  batch.castShadow = true;
  batch.receiveShadow = true;
  batch.frustumCulled = false;
  city.add(batch);
  const temp = new T.Object3D(),
    up = new T.Vector3(0, 1, 0),
    color = new T.Color();
  const shirts = [
    0xe94a33, 0x128581, 0xffbf39, 0x2258b2, 0x482364, 0xf78a60, 0x16a4ca,
  ];
  const rand = (n) => Math.abs(Math.sin(n * 782.31) * 54962) % 1;
  function add(c) {
    temp.updateMatrix();
    batch.setMatrixAt(batch.count, temp.matrix);
    batch.setColorAt(batch.count++, color.set(c));
  }
  return function draw(m, t, local, end) {
    batch.count = 0;
    for (let j = 0; j < 46; j++) {
      const offset = 4 + ((j * 13.7 + t * (rand(j + 9) - 0.48) + 10000) % 78);
      if (m + offset > end) continue;
      const [x, z, angle] = local(
          offset,
          (j % 2 ? 1 : -1) * (0.72 + rand(j) * 1.9),
        ),
        c = Math.cos(angle),
        s = Math.sin(angle);
      const size = 0.9 + rand(j + 6) * 0.16,
        phase = t * (8.3 + rand(j) * 1.2) + j;
      function pt(u, h, v) {
        return new T.Vector3(
          x + size * (u * c - v * s),
          size * h,
          -z - size * (u * s + v * c),
        );
      }
      function oval(u, h, v, w, b, d, col, tilt = 0) {
        temp.position.copy(pt(u, h, v));
        temp.scale.set(w * size, b * size, d * size);
        temp.rotation.set(tilt, angle, 0, "YXZ");
        add(col);
      }
      function limb(a, b, r, col) {
        temp.position.lerpVectors(a, b, 0.5);
        temp.scale.set(r * size, a.distanceTo(b) * 0.54 + r * 0.28, r * size);
        temp.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
        add(col);
      }
      const shirt = shirts[j % shirts.length],
        skin = [0xd6926d, 0xc28262, 0x935638, 0xe8ae89][j % 4],
        shorts = 0x202c40,
        shoe = j % 2 ? 0xff622d : 0xf9f9f5;
      const hip = 0.913 - 0.037 * Math.cos(phase * 2),
        twist = Math.sin(phase) * 0.06;
      oval(0, hip, 0, 0.19, 0.144, 0.135, shorts);
      oval(0, hip + 0.29, 0.047, 0.206, 0.348, 0.147, shirt, -0.15);
      oval(0, hip + 0.452, 0.072, 0.245, 0.145, 0.14, shirt);
      oval(0, hip + 0.586, 0.088, 0.071, 0.105, 0.071, skin);
      oval(0, hip + 0.744, 0.114, 0.104, 0.139, 0.111, skin);
      oval(0, hip + 0.79, 0.081, 0.114, 0.108, 0.116, 0x2a2022);
      if (j % 3 === 0) oval(0, hip + 0.84, 0.157, 0.123, 0.055, 0.178, shirt);
      oval(0, hip + 0.3, -0.101, 0.118, 0.084, 0.012, 0xfff9ee, -0.15);
      for (const side of [-1, 1]) {
        const a = phase + (side === 1 ? 0 : Math.PI),
          swing = Math.sin(a);
        const u = side * 0.103,
          front = 0.335 * Math.cos(a),
          lift = 0.35 * Math.max(0, swing) ** 1.5;
        const ankle = 0.098 + lift,
          dy = hip - ankle,
          l = Math.hypot(dy, front);
        const bend = Math.sqrt(Math.max(0, 0.451 ** 2 - (l * l) / 4));
        const knee = pt(
          u,
          (hip + ankle) / 2 + (front * bend) / l,
          front / 2 + (dy * bend) / l,
        );
        const pelvis = pt(u, hip, 0),
          foot = pt(u, ankle, front);
        limb(pelvis, knee, 0.087, skin);
        limb(pelvis, pelvis.clone().lerp(knee, 0.62), 0.106, shorts);
        limb(knee, foot, 0.063, skin);
        limb(foot, foot.clone().lerp(knee, 0.28), 0.056, 0xf4eee1);
        oval(u, ankle - 0.023, front + 0.05, 0.07, 0.062, 0.151, shoe, -lift);
        const shoulder = pt(side * 0.212, hip + 0.45, 0.07 + side * twist);
        const elbow = pt(
          side * 0.28,
          hip + 0.2 + 0.05 * Math.abs(Math.cos(a)),
          -0.015 - front * 0.56,
        );
        const hand = pt(
          side * 0.21,
          hip + 0.29 - front * 0.38,
          0.21 - front * 0.34,
        );
        limb(shoulder, elbow, 0.056, skin);
        limb(shoulder, shoulder.clone().lerp(elbow, 0.54), 0.077, shirt);
        limb(elbow, hand, 0.046, skin);
        oval(
          side * 0.21,
          hip + 0.29 - front * 0.38,
          0.21 - front * 0.34,
          0.049,
          0.069,
          0.048,
          skin,
        );
      }
    }
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  };
}
