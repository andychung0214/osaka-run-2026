import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function startZone(city) {
  const root = new T.Group();
  city.add(root);
  const palette = [
    "#fa5140",
    "#ffad14",
    "#56be61",
    "#00b8ba",
    "#1261b7",
    "#6639a8",
    "#dc2474",
  ];
  function label(w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.textAlign = "center";
    g.textBaseline = "middle";
    const fill = (color, x = 0, y = 0, a = w, b = h) => {
      g.fillStyle = color;
      g.fillRect(x, y, a, b);
    };
    const type = (s, x, y, size, color = "#101f38", max = w) => {
      g.fillStyle = color;
      g.font = "900 " + size + "px Arial";
      g.fillText(s, x, y, max);
    };
    paint(g, fill, type);
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    return new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  }
  const face = label(2048, 256, (g, fill, type) => {
    fill("#fffdf3");
    type("START", 1024, 136, 240, "#101724", 865);
    for (const s of [-1, 1]) {
      const x = 1024 + s * 634;
      type("OSAKA", x, 72, 68);
      type("MARATHON", x, 134, 48);
      type("2 0 2 6", x, 193, 43, "#1261b7");
      for (let j = 0; j < 5; j++) {
        g.save();
        g.translate(1024 + s * 896 + (j - 2) * 34, 114);
        g.transform(1, 0, -0.32, 1, 0, 0);
        fill(
          palette[j + 1],
          -15,
          -70 + Math.abs(j - 2) * 17,
          30,
          135 - Math.abs(j - 2) * 15,
        );
        g.restore();
      }
    }
    palette.forEach((c, i) => fill(c, i * 293, 242, 294, 14));
  });
  const bars = [],
    axis = new T.Vector3(0, 1, 0);
  function beam(a, b, width, color = 0xb6c1c8, depth = width) {
    const v = new T.Vector3(...a),
      to = new T.Vector3(...b),
      geo = new T.BoxGeometry(width, v.distanceTo(to), depth);
    geo.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        axis,
        to.clone().sub(v).normalize(),
      ),
    );
    v.lerp(to, 0.5);
    geo.translate(v.x, v.y, v.z);
    const colors = [],
      col = new T.Color(color);
    for (let j = 0; j < 24; j++) colors.push(col.r, col.g, col.b);
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    bars.push(geo);
  }
  function board(mat, x, y, z, w, h, angle = 0) {
    const obj = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    obj.position.set(x, y, z);
    obj.rotation.y = angle;
    root.add(obj);
    return obj;
  }
  board(face, 0, 4.48, -14.51, 12.1, 1.55);
  for (let z of [-14.6, -15.4]) {
    for (let y of [3.48, 3.71, 5.21, 5.61])
      beam([-6.55, y, z], [6.55, y, z], 0.061);
    for (let i = 0; i < 32; i++)
      for (let y of [3.48, 5.21])
        beam(
          [-6.54 + i * 0.409, y + (i % 2) * 0.4, z],
          [-6.54 + (i + 1) * 0.409, y + (1 - (i % 2)) * 0.4, z],
          0.038,
        );
  }
  const boards = ["#fbfaf2", "#142c6c"].map((bg, i) =>
    label(768, 180, (g, fill, type) => {
      fill(bg);
      type("OSAKA  /  RUN  2026", 402, 89, 66, i ? "white" : "#16284f", 640);
      palette.forEach((c, j) => fill(c, j * 110, 165, 110, 15));
    }),
  );
  const flags = palette.map((c) =>
    label(128, 640, (g, fill, type) => {
      fill(c);
      g.translate(64, 320);
      g.rotate(Math.PI / 2);
      type("OSAKA  2026", 0, 0, 75, "white", 560);
    }),
  );
  const cone = new T.CylinderGeometry(0.025, 0.19, 0.67, 16);
  const coneMat = new T.MeshLambertMaterial({ color: 0xff641e });
  const stripe = new T.MeshBasicMaterial({ color: 0xfff9e4 });
  for (let side of [-1, 1]) {
    const X = side * 6.25;
    for (let x of [X - 0.31, X + 0.31])
      for (let z of [-14.6, -15.4]) beam([x, 0, z], [x, 5.6, z], 0.076);
    for (let i = 0; i < 11; i++)
      beam(
        [X - 0.31, i * 0.5, -14.57],
        [X + 0.31, i * 0.5 + 0.5, -14.57],
        0.05,
      );
    for (let i = 0; i < 5; i++)
      beam(
        [X, 3.88 + i * 0.32, -14.51],
        [X, 4.18 + i * 0.32, -14.51],
        0.61,
        0x202533,
        0.5,
      );
    for (let x of [side * 3.7, side * 4.21]) {
      beam([x, 5.6, -15], [x, 5.92, -15], 0.47, 0x30373c, 0.18);
      beam([x, 5.68, -14.88], [x, 5.87, -14.88], 0.38, 0xfff9db, 0.07);
    }
    board(flags[side === 1 ? 3 : 6], side * 5.8, 1.81, -14.42, 0.7, 3.61);
    for (let i = 0; i < 6; i++)
      beam(
        [side * (5.39 - i * 0.051), 0, -14.6],
        [side * (5.39 - i * 0.051), 3.65, -14.6],
        0.054,
        palette[i],
      );
    for (let i = 0; i < 16; i++) {
      const z = -i * 3,
        x = side * 5.4;
      board(boards[i % 2], x, 0.55, z - 1.5, 2.94, 0.72, (-side * Math.PI) / 2);
      beam([x, 0.03, z], [x, 1.07, z], 0.065, 0x555d68);
      for (let y of [0.14, 1]) beam([x, y, z], [x, y, z - 3], 0.057, 0x646d75);
      if (i % 2 === 0) {
        const c = new T.Mesh(cone, coneMat);
        c.position.set(side * 5, 0.34, z);
        root.add(c);
        for (const h of [0.24, 0.44]) {
          const r = 0.19 - h * 0.245;
          const ring = new T.Mesh(
            new T.CylinderGeometry(r - 0.007, r + 0.016, 0.093, 16),
            stripe,
          );
          ring.position.set(side * 5, h, z);
          root.add(ring);
        }
        beam([side * 5, 0.01, z], [side * 5, 0.068, z], 0.48, 0x282936);
      }
      if (i > 5 && i % 2 === 0) {
        beam([x, 0, z], [x, 4.95, z], 0.035);
        board(flags[(i + side + 7) % 7], x, 3.34, z, 0.65, 3.18, -side * 0.38);
      }
    }
  }
  for (let i = 0; i < 3; i++)
    beam(
      [-5, 0.038, -15 + i * 0.27],
      [5, 0.038, -15 + i * 0.27],
      0.25,
      i === 1 ? 0xf0f8ff : 0x007ccb,
      0.025,
    );

  let seed = 191;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const bark = new T.MeshLambertMaterial({ color: 0x594839 });
  const foliage = label(512, 512, (g) => {
    for (let i = 0; i < 170; i++) {
      const a = rnd() * 6.28,
        d = 195 * Math.sqrt(rnd()),
        x = 256 + Math.cos(a) * d,
        y = 256 + Math.sin(a) * d;
      for (let j = 0; j < 125; j++) {
        g.fillStyle = ["#253a27", "#48612f", "#728349", "#354e30", "#899657"][
          Math.floor(rnd() * 5)
        ];
        g.beginPath();
        g.ellipse(
          x + rnd() * 72 - 36,
          y + rnd() * 72 - 36,
          1 + rnd() * 4,
          1 + rnd() * 2,
          rnd() * 3,
          0,
          6.29,
        );
        g.fill();
      }
    }
  });
  foliage.alphaTest = 0.45;
  for (const side of [-1, 1])
    for (let n = 0; n < 6; n++) {
      const x = side * (8.7 + rnd()),
        z = -6 - n * 8;
      const trunk = new T.Mesh(new T.CylinderGeometry(0.11, 0.27, 6, 9), bark);
      trunk.position.set(x, 3, z);
      root.add(trunk);
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4,
          tx = x + Math.cos(a) * 3,
          tz = z + Math.sin(a) * 3,
          h = 5 + rnd() * 4;
        const p = [tx, h, tz];
        const q = [x + Math.cos(a) * 1.36, h - 1.5, z + Math.sin(a) * 1.36];
        beam([x, 2.4 + rnd() * 2, z], q, 0.14, 0x594635);
        beam(q, p, 0.079, 0x594635);
        for (let j = 0; j < 6; j++)
          beam(
            p,
            [tx + rnd() * 3 - 1.5, h + 1 + rnd(), tz + rnd() * 3 - 1.5],
            0.028,
            0x483930,
          );
        if (side > 0 || n >= 2) {
          const b = board(foliage, tx, h + 0.9, tz, 5, 4, a);
          b.castShadow = true;
          b.rotation.x = rnd() - 0.5;
        }
      }
    }
  const mesh = new T.Mesh(
    mergeGeometries(bars),
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  const road = new T.Mesh(
    new T.PlaneGeometry(15, 50),
    new T.MeshLambertMaterial({ color: 0x545963 }),
  );
  const surface = label(1024, 1024, (g, fill) => {
    fill("#939499");
    for (let j = 0; j < 9; j++) {
      const size = 4 << j,
        c = document.createElement("canvas");
      c.width = c.height = size;
      const h = c.getContext("2d"),
        data = h.createImageData(size, size);
      for (let i = 0; i < data.data.length; i += 4) {
        const v = rnd() * 255;
        data.data.set([v, v, v, 255], i);
      }
      h.putImageData(data, 0, 0);
      g.globalAlpha = 0.09 + j * 0.019;
      g.drawImage(c, 0, 0, 1024, 1024);
    }
  }).map;
  surface.wrapS = surface.wrapT = T.RepeatWrapping;
  surface.repeat.set(2, 7);
  road.material.map = surface;
  road.material.color.set(0x999ba0);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.003, -24);
  road.receiveShadow = true;
  root.add(road);
  return (m, local) => {
    root.visible = m < 66;
    if (root.visible) {
      const [x, z, a] = local(-m);
      root.position.set(x, 0, -z);
      root.rotation.y = a;
    }
  };
}
