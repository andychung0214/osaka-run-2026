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
    city.fog = new T.Fog([0xfff5e6, 0xd3dbe4, 0xffb790][weather], 26, 158);
    sun.intensity = [2, 0.55, 1.1][weather];
    cube.count = leaf.count = 0;
    const end = route.at(-1)[0],
      v = (s, k) => value(Math.max(0, Math.min(end, s)), k),
      heading = Math.atan2(
        (v(m + 12, 2) - v(m - 6, 2)) * 91400,
        (v(m + 12, 1) - v(m - 6, 1)) * 111200,
      );
    const xAt = (z) => {
      let dx = (v(m + z, 2) - v(m, 2)) * 91400,
        dy = (v(m + z, 1) - v(m, 1)) * 111200;
      return (
        Math.tanh((dx * Math.cos(heading) - dy * Math.sin(heading)) / 40) *
        Math.min(40, z * 0.33)
      );
    };
    box(0, -0.31, 65, 500, 0.5, 300, 0xc1bdb3);
    for (let j = Math.floor(m / 4) - 4; j < m / 4 + 40; j++) {
      let z = j * 4 - m,
        x = xAt(z);
      box(x, -0.06, z, 15, 0.12, 4.1, 0x545868);
      for (let side of [-1, 1]) {
        box(x + side * 3, 0.009, z, 0.105, 0.015, 2.2, 0xfff6da);
        box(x + side * 6.8, 0.01, z, 0.16, 0.03, 4.02, 0xfffef2);
        box(
          x + side * 7.55,
          0.48,
          z,
          0.22,
          0.96,
          4,
          j % 3 === 0 ? 0xf34b39 : 0x213552,
        );
        box(x + side * 7.55, 1, z, 0.24, 0.08, 4, 0xffffff);
        if (j % 3 === 0) {
          let a = x + side * 9.4;
          box(a, 2, z, 0.28, 4, 0.28, 0x765c47);
          for (let k = -1; k <= 1; k++)
            box(
              a + k,
              4.7 + rand(j + k),
              z + k,
              1.85,
              2.2,
              1.9,
              [0x789357, 0x407562, 0x98ab5f][k + 1],
              0,
              leaf,
            );
          box(a - side * 0.8, 2.25, z, 0.08, 4.5, 0.08, 0xeae5d7);
          box(
            a - side * 1.23,
            3.1,
            z,
            0.8,
            2.8,
            0.08,
            j % 2 ? 0xff4738 : 0x1e5384,
          );
          box(a - side * 1.23, 3.55, z - 0.06, 0.46, 0.46, 0.07, 0xffffff);
        }
        if (j % 4 === 0) {
          let n = j + side * 87,
            h = 12 + Math.floor(rand(n) * 14) * 3,
            u = x + side * 23;
          box(
            u,
            h / 2,
            z,
            16,
            h,
            15.6,
            [0xe2d9c7, 0xb5c6cf, 0xedeae2, 0x8998aa][
              Math.floor(rand(n + 5) * 4)
            ],
          );
          box(u, h + 1, z, 7, 2, 8, 0x999998);
          for (let y = 3; y < h; y += 3) {
            box(u, y, z - 7.82, 14, 1.65, 0.1, 0x47637b);
            box(u - side * 8, y, z, 0.15, 1.65, 14, 0x56758c);
          }
          for (let k = -6; k < 7; k += 3)
            box(u + k, h / 2, z - 7.9, 0.24, h, 0.18, 0xdddcd2);
          box(u - side * 7, 6, z - 8, 1.5, 6, 0.4, n % 3 ? 0xc53b32 : 0x134780);
          for (let k = 0; k < 4; k++)
            box(u - side * 7, 4 + k * 1.3, z - 8.23, 0.83, 0.72, 0.1, 0xffedd4);
        }
      }
    }
    let arch = m < 34 ? 27 : end + 1;
    sign.visible = arch - m < 145 && arch >= m - 3;
    if (sign.visible) {
      let z = arch - m,
        x = xAt(z);
      sign.position.set(x, 5.45, -z);
      for (let s of [-1, 1]) box(x + s * 6.7, 2.7, z, 0.66, 5.4, 0.7, 0xe33826);
    }
    for (let j = 0; j < 48; j++) {
      let z = 4 + ((j * 13.7 + t * (rand(j + 9) - 0.48) + 10000) % 78),
        x = xAt(z) + (j % 2 ? 1 : -1) * (0.98 + rand(j) * 4.85),
        p = t * 8 + j,
        y = Math.abs(Math.sin(p)) * 0.055,
        c = [0xe84132, 0x008e95, 0xffb328, 0x2258b2, 0x202238, 0xff7860][j % 6],
        skin = 0xd99a72;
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
    for (const b of [cube, leaf]) {
      b.instanceMatrix.needsUpdate = true;
      b.instanceColor.needsUpdate = true;
    }
    camera.position.set(
      0,
      high ? 11 : 1.68 + 0.018 * Math.sin(t * 16),
      high ? 7 : 0,
    );
    camera.rotation.set(high ? -0.45 : -0.015, yaw, 0, "YXZ");
    renderer.render(city, camera);
  };
}
