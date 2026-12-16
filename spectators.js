import * as T from "three";
import { spans } from "./crossings";
export function spectators(city) {
  const batch = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshLambertMaterial(),
    1900,
  );
  batch.frustumCulled = false;
  batch.castShadow = true;
  batch.receiveShadow = true;
  city.add(batch);
  const obj = new T.Object3D(),
    color = new T.Color(),
    up = new T.Vector3(0, 1, 0);
  const palette = [
    0x1d3249, 0xb7322a, 0xcfa16c, 0xe6e5dc, 0x147678, 0x334964, 0xff8445,
  ];
  function fill(c) {
    obj.updateMatrix();
    batch.setMatrixAt(batch.count, obj.matrix);
    batch.setColorAt(batch.count++, color.set(c));
  }
  const banners = [
    "がんばれ！",
    "大阪へようこそ",
    "ファイト！",
    "あと少し！",
  ].map((word, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 144;
    const g = canvas.getContext("2d");
    g.fillStyle = ["#e94832", "#103355", "#007664", "#cf3957"][i];
    g.fillRect(0, 0, 512, 144);
    g.font = "bold 69px sans-serif";
    g.fillStyle = "white";
    g.textAlign = "center";
    g.fillText(word, 256, 99, 481);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  });
  const signs = Array.from({ length: 18 }, () => {
    const sign = new T.Mesh(new T.PlaneGeometry(1.46, 0.41), banners[0]);
    city.add(sign);
    return sign;
  });
  const rand = (i) => Math.abs(Math.sin(i * 47.27) * 27361) % 1;
  return (m, t, local, end) => {
    batch.count = 0;
    let count = 0;
    for (let i = Math.floor(m) - 9; i < m + 95; i++) {
      if (i < 0 || i > end || spans.some(([a, b]) => i > a - 4 && i < b + 4))
        continue;
      for (const side of [-1, 1]) {
        const seed = i * 7 + side;
        if (
          rand(seed) > (i < 90 ? 0.78 : i < 2000 ? 0.5 : 0.36) ||
          (i % 100 < 12 && i > 90)
        )
          continue;
        const [x, z, angle] = local(
          i - m,
          side * (4.25 + rand(seed + 2) * 0.85),
        );
        const a = angle - side * 1.13,
          c = Math.cos(a),
          s = Math.sin(a),
          height = 0.89 + 0.18 * rand(seed + 5),
          coat = palette[Math.floor(rand(seed + 4) * palette.length)];
        const point = (u, h, v = 0) =>
          new T.Vector3(x + u * c + v * s, h * height, -z - u * s + v * c);
        function oval(p, w, h, d, col) {
          obj.position.copy(p);
          obj.quaternion.identity();
          obj.scale.set(w, h * height, d);
          fill(col);
        }
        function limb(a, b, r, col) {
          obj.position.lerpVectors(a, b, 0.5);
          obj.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
          obj.scale.set(r, a.distanceTo(b) * 0.59, r);
          fill(col);
        }
        const skin = 0xd69973;
        oval(point(0, 1.12), 0.235, 0.416, 0.186, coat);
        oval(point(0, 1.61), 0.119, 0.146, 0.113, skin);
        oval(point(0, 1.69, -0.02), 0.128, 0.106, 0.125, 0x292127);
        const flag = i % 13 === 0 && count < signs.length;
        for (let j of [-1, 1]) {
          limb(point(0.113 * j, 0.86), point(0.132 * j, 0.08), 0.09, 0x263343);
          oval(point(0.132 * j, 0.055, 0.034), 0.096, 0.061, 0.125, 0x292632);
          const wave = Math.sin(4 * t + seed + j);
          const elbow = point(0.31 * j, flag ? 1.63 : 1.27 + 0.19 * wave, 0.12),
            hand = point(
              j * (flag ? 0.4 : 0.37 + 0.135 * wave),
              flag ? 1.96 : 1.6 + 0.23 * wave,
              0.21,
            );
          limb(point(0.164 * j, 1.38), elbow, 0.077, coat);
          limb(elbow, hand, 0.064, coat);
          oval(hand, 0.067, 0.096, 0.058, skin);
        }
        if (flag) {
          const sign = signs[count++];
          sign.visible = true;
          sign.position.copy(point(0, 2.09, 0.21));
          sign.rotation.y = -side * 0.65 + angle;
          sign.material = banners[i > end - 1100 ? 3 : i % 3];
        }
      }
    }
    for (; count < signs.length; count++) signs[count].visible = false;
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  };
}
