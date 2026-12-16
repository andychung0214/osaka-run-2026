import { buildCity } from "./plateau";
import * as T from "three";
export function scene(el, route, value) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true }),
    city = new T.Scene(),
    camera = new T.PerspectiveCamera(69, 1, 0.08, 300);
  el.append(renderer.domElement);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const hemi = new T.HemisphereLight(0xfffaff, 0xd9c2b0, 1.65),
    sun = new T.DirectionalLight(0xfff1cd, 2);
  sun.position.set(-50, 70, -25);
  city.add(hemi, sun);
  const cube = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshLambertMaterial(),
      9000,
    ),
    leaf = new T.InstancedMesh(
      new T.DodecahedronGeometry(1),
      new T.MeshLambertMaterial({ flatShading: true }),
      500,
    );
  for (const batch of [cube, leaf]) {
    batch.frustumCulled = false;
    city.add(batch);
  }
  const obj = new T.Object3D(),
    color = new T.Color();
  function box(x, y, z, w, h, d, c, a = 0, b = cube) {
    obj.position.set(x, y, -z);
    obj.scale.set(w, h, d);
    obj.rotation.x = a;
    obj.updateMatrix();
    b.setMatrixAt(b.count, obj.matrix);
    b.setColorAt(b.count++, color.set(c));
  }
  const banner = document.createElement("canvas");
  banner.width = 1024;
  banner.height = 128;
  const ctx = banner.getContext("2d");
  ctx.fillStyle = "#ed402c";
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = "white";
  ctx.font = "italic 900 82px Arial";
  ctx.textAlign = "center";
  ctx.fillText("OSAKA   RUN   2026", 512, 94);
  const sign = new T.Mesh(
    new T.PlaneGeometry(14, 1.75),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(banner),
      side: T.DoubleSide,
    }),
  );
  city.add(sign);
  const rand = (n) => Math.abs(Math.sin(n * 713.618) * 34952) % 1;
  const locate = buildCity(city, route, value);
  let width, height;
  return (m, t, high, weather, yaw) => {
    if (width !== el.clientWidth || height !== el.clientHeight) {
      width = el.clientWidth;
      height = el.clientHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    el.style.background = [
      "linear-gradient(#479ce8,#fff6e2 52%)",
      "linear-gradient(#788ba2,#eef1f4 52%)",
      "linear-gradient(#55558c,#ff9972 44%,#ffedba 55%)",
    ][weather];
    city.fog = new T.Fog([0xfff5e6, 0xd3dbe4, 0xffb790][weather], 60, 285);
    sun.intensity = [2, 0.55, 1.1][weather];
    cube.count = leaf.count = 0;

    const end = route.at(-1)[0],
      local = locate(m);
    box(0, -0.32, 65, 650, 0.5, 650, 0xa3b499);
    function placed(z, side, y, w, h, d, c) {
      const [x, f, r] = local(z, side);
      obj.rotation.y = r;
      box(x, y, f, w, h, d, c);
      obj.rotation.y = 0;
    }
    for (let j = Math.floor(m / 3) - 7; j < m / 3 + 52; j++) {
      let z = j * 3 - m;
      if (j * 3 < 0 || j * 3 > end) continue;
      placed(z, 0, -0.036, 6, 0.052, 3.6, 0x606978);
      for (const side of [-1, 1]) {
        placed(z, side * 2.85, 0.012, 0.085, 0.02, 3.1, 0xfce8c0);
        if (j % 2 === 0) placed(z, side * 1.35, 0.014, 0.08, 0.02, 2, 0xfffdf2);
        if (j % 4 === 0) {
          placed(
            z,
            side * 3.25,
            0.43,
            0.12,
            0.86,
            2.5,
            j % 8 ? 0xe74a37 : 0x1d3954,
          );
          placed(z, side * 3.25, 0.88, 0.14, 0.055, 2.5, 0xffffff);
        }
      }
    }
    for (let j = Math.floor(m / 14) - 2; j < m / 14 + 12; j++) {
      const s = j * 14,
        z = s - m;
      if (s < 0 || s > 480) continue;
      for (let side of [-1, 1]) {
        if (side === -1 && s < 90) continue;
        const [x, f] = local(z, side * (side === 1 ? 12 : 10));
        box(x, 2, f, 0.28, 4, 0.28, 0x695649);
        for (let k = -1; k <= 1; k++)
          box(
            x + k,
            4.8 + rand(j + k),
            f + k,
            1.8,
            2.4,
            1.7,
            [0x688b55, 0x487b68, 0x99ad63][k + 1],
            0,
            leaf,
          );
      }
    }
    for (let stop of [489, 1189, 1610])
      if (Math.abs(stop - m) < 125) {
        for (let j = -6; j <= 6; j++)
          placed(stop - m, j * 0.85, 0.031, 0.48, 0.025, 3.8, 0xfff9e4);
        placed(stop - m + 6, -5, 3, 0.17, 6, 0.17, 0x4a545f);
        placed(stop - m + 6, -2.5, 5.85, 5, 0.12, 0.12, 0x4a545f);
        placed(stop - m + 6, 0, 5.55, 1.6, 0.55, 0.3, 0x27323c);
        for (let j = -1; j <= 1; j++)
          placed(
            stop - m + 5.8,
            j * 0.48,
            5.55,
            0.32,
            0.32,
            0.1,
            j === -1 ? 0x43eeaa : 0x56616c,
          );
      }
    let arch = m < 34 ? 27 : end + 1;
    sign.visible = arch - m < 145 && arch >= m - 3;
    if (sign.visible) {
      let z = arch - m,
        [x, f, r] = local(z);
      sign.position.set(x, 5.45, -f);
      sign.rotation.y = r;
      for (let s of [-1, 1]) placed(z, s * 6.7, 2.7, 0.66, 5.4, 0.7, 0xe33826);
    }
    for (let j = 0; j < 48; j++) {
      let distance = 4 + ((j * 13.7 + t * (rand(j + 9) - 0.48) + 10000) % 78),
        [x, z, angle] = local(
          distance,
          (j % 2 ? 1 : -1) * (0.65 + rand(j) * 1.95),
        ),
        p = t * 8 + j,
        y = Math.abs(Math.sin(p)) * 0.055,
        c = [0xe84132, 0x008e95, 0xffb328, 0x2258b2, 0x202238, 0xff7860][j % 6],
        skin = 0xd99a72;
      if (m + distance > end) continue;
      obj.rotation.y = angle;
      box(x, 0.016, z, 0.82, 0.018, 0.35, 0x383c4a);
      box(x, 1.16 + y, z, 0.43, 0.59, 0.27, c);
      box(x, 1.2 + y, z - 0.15, 0.29, 0.17, 0.03, 0xfff4dc);
      box(x, 1.62 + y, z, 0.24, 0.29, 0.25, skin);
      box(x, 1.72 + y, z - 0.04, 0.27, 0.17, 0.28, 0x242537);
      box(x, 0.86 + y, z, 0.4, 0.22, 0.28, 0x222738);
      for (let s of [-1, 1]) {
        let a = Math.sin(p) * s * 0.48,
          b = a - 0.5 + Math.cos(p) * s * 0.38,
          u = x + s * 0.12;
        box(u, 0.65 + y, z + 0.2 * Math.sin(a), 0.155, 0.44, 0.17, 0x25293b, a);
        let foot = z + 0.39 * Math.sin(a) + 0.38 * Math.sin(b);
        box(
          u,
          0.29 + y,
          foot - 0.19 * Math.sin(b),
          0.115,
          0.43,
          0.115,
          skin,
          b,
        );
        box(
          u,
          0.09 + y + 0.23 * (1 - Math.cos(b)),
          foot,
          0.145,
          0.12,
          0.28,
          j % 2 ? 0xff6944 : 0xf9f8e6,
        );
        box(
          x + s * 0.29,
          1.23 + y,
          z - 0.17 * Math.sin(a),
          0.115,
          0.38,
          0.13,
          skin,
          -a,
        );
        box(
          x + s * 0.29,
          1.09 + y,
          z - 0.34 * Math.sin(a) + 0.13,
          0.11,
          0.12,
          0.34,
          skin,
        );
      }
    }
    obj.rotation.y = 0;
    for (const b of [cube, leaf]) {
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
    }
    const front = m === 0 && yaw === 1.38;
    camera.fov = front ? 82 : 69;
    camera.updateProjectionMatrix();
    camera.position.set(
      0,
      front ? 15 : high ? 18 : 1.68 + 0.018 * Math.sin(t * 16),
      high ? 7 : 0,
    );
    camera.rotation.set(
      front ? 0.02 : high ? -0.55 : Math.abs(yaw) > 0.8 ? 0.29 : -0.015,
      yaw,
      0,
      "YXZ",
    );
    renderer.render(city, camera);
  };
}

