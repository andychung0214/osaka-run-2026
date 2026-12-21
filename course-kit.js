import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { spans } from "./crossings";

const navy = "#102a47",
  pine = "#075a46",
  cream = "#fcfbf3";
const rainbow = [
  "#e44755",
  "#f3972d",
  "#facb31",
  "#74ba57",
  "#00afa4",
  "#2885c6",
  "#634b9e",
];
function print(w, h, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const fill = (color, x = 0, y = 0, a = w, b = h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, a, b);
  };
  const text = (s, x, y, size, color, max = w) => {
    ctx.fillStyle = color;
    ctx.font = "900 " + size + "px Arial, sans-serif";
    ctx.fillText(s, x, y, max);
  };
  paint(ctx, fill, text);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return new T.MeshLambertMaterial({ map, side: T.DoubleSide });
}
function ribbon(fill, w, y, h) {
  rainbow.forEach((color, i) => fill(color, (i * w) / 7, y, w / 7 + 1, h));
}
function painted(g, col) {
  const a = [],
    c = new T.Color(col);
  for (let i = 0; i < g.attributes.position.count; i++) a.push(c.r, c.g, c.b);
  return g.setAttribute("color", new T.Float32BufferAttribute(a, 3));
}
function cone() {
  const pieces = [
    painted(
      new T.BoxGeometry(0.44, 0.061, 0.44).translate(0, 0.031, 0),
      0x222430,
    ),
  ];
  const r = (h) => 0.176 - 0.243 * h;
  let low = 0;
  for (const [top, color] of [
    [0.19, 0xf44e16],
    [0.275, 0xfaf6de],
    [0.392, 0xf44e16],
    [0.476, 0xfaf6de],
    [0.63, 0xf44e16],
  ]) {
    pieces.push(
      painted(
        new T.CylinderGeometry(r(top), r(low), top - low, 14).translate(
          0,
          (top + low) * 0.5 + 0.06,
          0,
        ),
        color,
      ),
    );
    low = top;
  }
  return mergeGeometries(pieces);
}
function barricade() {
  const bars = [];
  function bar(w, h, d, x, y, z, col) {
    bars.push(painted(new T.BoxGeometry(w, h, d).translate(x, y, z), col));
  }
  for (const x of [-1.17, 1.17]) {
    bar(0.042, 0.96, 0.044, x, 0.49, 0, 0x606a77);
    bar(0.115, 0.055, 0.49, x, 0.031, 0, 0x383f47);
  }
  for (const y of [0.154, 0.96]) bar(2.4, 0.04, 0.046, 0, y, 0, 0xc7c9c5);
  for (let i = -5; i <= 5; i++)
    bar(0.022, 0.8, 0.022, i * 0.195, 0.555, 0, 0x939ea8);
  return mergeGeometries(bars);
}
function panel(color, copy, ink) {
  return print(768, 220, (ctx, fill, text) => {
    fill(color);
    ribbon(fill, 768, 205, 15);
    ctx.save();
    ctx.translate(105, 65);
    ctx.transform(1, 0, -0.34, 1, 0, 0);
    rainbow
      .slice(2)
      .forEach((c, i) =>
        fill(
          c,
          (i - 2) * 20,
          Math.abs(i - 2) * 7,
          17,
          82 - Math.abs(i - 2) * 9,
        ),
      );
    ctx.restore();
    text(copy, 455, 90, 77, ink, 545);
    text("O S A K A     /     2 0 2 6", 455, 159, 28, ink, 500);
  });
}
function finishZone(city) {
  const root = new T.Group();
  city.add(root);
  const steel = [];
  function box(x, y, z, w, h, d, col, rot = 0) {
    steel.push(
      painted(new T.BoxGeometry(w, h, d).rotateZ(rot).translate(x, y, z), col),
    );
  }
  function board(mat, x, y, z, w, h, yaw = 0) {
    const label = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    label.rotation.y = yaw;
    label.position.set(x, y, z);
    label.receiveShadow = true;
    root.add(label);
  }
  const gantry = print(2048, 320, (_, fill, text) => {
    fill(cream);
    text("FINISH", 1024, 154, 255, "#101725", 1000);
    for (const x of [270, 1778]) {
      text("OSAKA", x, 95, 85, navy);
      text("MARATHON", x, 174, 64, navy);
      text("2  0  2  6", x, 244, 52, pine);
    }
    ribbon(fill, 2048, 301, 19);
  });
  board(gantry, 0, 4.37, 0.44, 10.8, 1.69);
  const thanks = print(1536, 256, (_, fill, text) => {
    fill(pine);
    text("おつかれさまでした！", 768, 98, 113, cream, 1420);
    text(
      "O S A K A    /    2 0 2 6     +     F I N I S H E R",
      768,
      201,
      38,
      cream,
    );
    ribbon(fill, 1536, 246, 10);
  });
  board(thanks, 0, 3.75, -15, 9.6, 1.6);

  const cups = new T.InstancedMesh(
    new T.CylinderGeometry(0.045, 0.028, 0.11, 10),
    new T.MeshLambertMaterial({ color: 0xfff7dd }),
    432,
  );
  const transform = new T.Matrix4();
  for (let j = 0; j < 432; j++) {
    const side = j % 2 ? 1 : -1,
      line = Math.floor(j / 2),
      row = line % 3,
      column = Math.floor(line / 3);
    cups.setMatrixAt(
      j,
      transform.makeTranslation(
        side * (5.64 + row * 0.14),
        1.1,
        -2.95 -
          5.5 * Math.floor(column / 12) -
          0.28 * (column % 12) -
          0.035 * row,
      ),
    );
  }
  root.add(cups);
  const finishFlag = print(192, 896, (ctx, fill, text) => {
    fill(navy);
    ctx.translate(96, 448);
    ctx.rotate(Math.PI / 2);
    text("OSAKA   2026", 0, 0, 103, cream, 820);
  });
  for (const z of [-0.36, 0.36]) {
    for (const h of [3.32, 3.59, 5.18, 5.56])
      box(0, h, z, 11.54, 0.061, 0.065, 0xabb8c1);
    for (let i = 0; i < 32; i++)
      box(
        -5.58 + i * 0.36,
        5.37,
        z,
        0.048,
        0.53,
        0.045,
        0xacb5bb,
        i % 2 ? 0.76 : -0.76,
      );
  }
  for (const s of [-1, 1]) {
    const x = s * 5.42;
    for (const z of [-0.36, 0.36])
      for (const dx of [-0.3, 0.3])
        box(x + dx, 2.79, z, 0.083, 5.58, 0.083, 0x939da2);
    for (let j = 0; j < 10; j++)
      box(
        x,
        0.28 + j * 0.55,
        0.36,
        0.05,
        0.81,
        0.05,
        0xc5d0d8,
        j % 2 ? 0.83 : -0.83,
      );
    for (let i = 0; i < 7; i++)
      box(s * (5.05 - 0.07 * i), 1.76, 0.36, 0.07, 3.52, 0.13, rainbow[i]);
    box(x, 3.95, 0.51, 0.63, 1.66, 0.44, 0x232633);
    box(s * 4.78, 2.24, -15.15, 0.18, 4.48, 0.18, 0x78868c);
    for (let k = 0; k < 7; k++) {
      const z = 2 + k * 8;
      box(s * 5.9, 2.23, z, 0.047, 4.46, 0.047, 0xc5c7cf);
      board(finishFlag, s * 5.62, 2.89, z, 0.66, 3.1, -s * 0.56);
    }
    // Recovery tents beyond the timing line. The recorded path ends at z=0.
    for (let k = 0; k < 6; k++) {
      const z = -4.5 - k * 5.5;
      for (const t of [-1, 1]) {
        box(
          s * 8 + t * 1.4,
          3.1,
          z,
          3.07,
          0.12,
          5.44,
          k % 2 ? 0xe6ebeb : 0x267f86,
          -0.34 * t,
        );
        for (const d of [-2.6, 2.6])
          box(s * 8 + t * 2.75, 1.28, z + d, 0.065, 2.56, 0.065, 0xb8bdc0);
      }
      box(s * 5.21, 2.44, z, 0.08, 0.37, 5.43, k % 2 ? 0x286d78 : 0xecefe9);
      box(s * 6, 0.49, z, 1, 0.98, 4.2, 0x254464);
      box(s * 6, 1, z, 1.08, 0.09, 4.25, 0xd9e1dd);
    }
    for (let j = 0; j < 10; j++)
      box(s * 3.54, 0.46, -j * 3 - 1.5, 0.09, 0.92, 2.94, j % 2 ? navy : pine);
  }
  box(0, -0.045, -25, 15, 0.089, 53, 0x505862);
  box(0, 0.012, -9.25, 6.8, 0.021, 21.5, 0x215894);
  for (let i = -2; i <= 2; i++)
    box(0, 0.038, i * 0.24, 9.3, 0.026, 0.225, i % 2 ? cream : pine);
  const mesh = new T.Mesh(
    mergeGeometries(steel),
    new T.MeshLambertMaterial({ vertexColors: true }),
  );
  mesh.castShadow = mesh.receiveShadow = true;
  root.add(mesh);
  return (m, end, local) => {
    root.visible = end - m < 185;
    if (root.visible) {
      const [x, z, angle] = local(end - m);
      root.position.set(x, 0, -z);
      root.rotation.y = angle;
    }
  };
}
export function courseKit(city) {
  const finish = finishZone(city);
  const batches = [];
  function batch(geo, mat, limit) {
    const mesh = new T.InstancedMesh(geo, mat, limit);
    mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    batches.push(mesh);
    city.add(mesh);
    return mesh;
  }
  const metal = new T.MeshLambertMaterial({ vertexColors: true });
  const feet = batch(cone(), metal, 96),
    rail = batch(barricade(), metal, 160);
  const graphics = [
    panel(cream, "OSAKA RUN", navy),
    panel(pine, "ファイト！", cream),
    panel(navy, "OSAKA RUN", cream),
    panel(cream, "がんばれ！", pine),
  ].map((mat) => batch(new T.PlaneGeometry(2.31, 0.686), mat, 160));
  const obj = new T.Object3D();
  function place(mesh, local, at, offset, h, yaw = 0) {
    const [x, z, r] = local(at, offset);
    obj.position.set(x, h, -z);
    obj.rotation.set(0, r + yaw, 0);
    obj.updateMatrix();
    mesh.setMatrixAt(mesh.count++, obj.matrix);
  }
  // Markers follow the watch's distance, not official course kilometre posts.
  const marker = new T.Group();
  const board = new T.Mesh(new T.PlaneGeometry(1.03, 1.33));
  board.position.set(0, 2.05, 0.062);
  marker.add(board);
  const pole = new T.Mesh(
    new T.CylinderGeometry(0.042, 0.05, 2.65, 10),
    new T.MeshLambertMaterial({ color: 0x444e58 }),
  );
  pole.position.y = 1.325;
  marker.add(pole);
  city.add(marker);
  let lastKm = 0;
  return (m, end, local) => {
    finish(m, end, local);
    for (const b of batches) b.count = 0;
    const km = Math.ceil(m / 1000);
    const dist = km * 1000 - m;
    marker.visible = km > 0 && dist < 142 && km * 1000 < end;
    if (marker.visible) {
      if (lastKm !== km) {
        board.material.map?.dispose();
        board.material.dispose();
        board.material = print(256, 332, (_, fill, text) => {
          fill(navy);
          fill(cream, 4, 4, 248, 324);
          fill(pine, 8, 8, 240, 64);
          text("GPS    /    km", 128, 40, 32, cream);
          text(String(km), 128, 179, 157, navy, 230);
          text("OSAKA  2026", 128, 284, 26, pine);
          ribbon(fill, 240, 305, 14);
        });
        lastKm = km;
      }
      const side = local.space && !local.space(km * 1000, -3.94, 0.65) ? 1 : -1;
      if (local.space && !local.space(km * 1000, side * 3.94, 0.65))
        marker.visible = false;
      const [x, z, r] = local(dist, side * 3.94);
      marker.position.set(x, 0, -z);
      marker.rotation.y = r - side * 0.3;
    }
    for (
      let j = Math.max(20, Math.floor((m - 18) / 2.45));
      j * 2.45 < Math.min(m + 138, end - 1);
      j++
    ) {
      const at = j * 2.45,
        closing = at > end - 99;
      const bridge = spans.some(([a, b]) => at > a - 1 && at < b + 1);
      for (const side of [-1, 1]) {
        const slot = j + (side === 1 ? 3 : 0);
        const offset = side * 3.59;
        if (local.space && !local.space(at, offset, 0.34)) continue;
        if (
          !bridge &&
          (closing || at < 100 || slot % 11 < 3 || at % 1000 > 972)
        ) {
          if (
            local.space &&
            (!local.space(at - 1.2, offset, 0.26) ||
              !local.space(at + 1.2, offset, 0.26))
          )
            continue;
          place(rail, local, at - m, offset, 0.0, (-side * Math.PI) / 2);
          if (closing || slot % 3 !== 0) {
            const index = (j + Math.floor(at / 65)) % 4;
            place(
              graphics[index],
              local,
              at - m,
              offset - side * 0.035,
              0.55,
              (-side * Math.PI) / 2,
            );
          }
        } else if (slot % 4 === 0) place(feet, local, at - m, offset, 0.01);
      }
    }
    for (const b of batches) {
      b.visible = b.count > 0;
      b.instanceMatrix.needsUpdate = true;
    }
  };
}
