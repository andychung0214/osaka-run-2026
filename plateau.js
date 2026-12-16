import { landscape } from "./crossings";
import { detail } from "./materials";
import * as T from "three";
import features from "./city.json";
export function buildCity(city, route, value) {
  const group = new T.Group();
  city.add(group);
  const end = route.at(-1)[0];
  function point(m) {
    m = Math.max(0, Math.min(end, m));
    if (m > 1600 && m < 1650) {
      const a = m <= 1620 ? point(1600) : [518, 1225],
        b = m <= 1620 ? [518, 1225] : point(1650),
        f = m <= 1620 ? (m - 1600) / 20 : (m - 1620) / 30;
      return a.map((x, i) => x + (b[i] - x) * f);
    }
    return [
      (value(m, 2) - route[0][2]) * 91400,
      (value(m, 1) - route[0][1]) * 111200,
    ];
  }
  function bearing(m) {
    let a = point(m - 7),
      b = point(m + 10);
    return Math.atan2(b[0] - a[0], b[1] - a[1]);
  }
  // 府廳正門以 PLATEAU 東側凸出立面兩端定位，柱廊及細部為示意。
  const entrance = new T.Group();
  entrance.position.set(-33.55, 0, -8);
  entrance.rotation.y = Math.atan2(2.7, 20.8);
  group.add(entrance);
  function stone(x, y, z, w, h, d, color) {
    const part = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshLambertMaterial({ color }),
    );
    part.position.set(x, y, z);
    entrance.add(part);
  }
  for (const y of [5, 10, 34, 39.8, 40.6])
    stone(0.23, y, 0, 0.78, 0.48, 21.4, 0xe2ded4);
  for (let i = -3; i <= 3; i++) {
    stone(0.4, 19.8, i * 3.05, 1, 29, 0.68, 0xe6e1d6);
    for (const y of [6, 33.8])
      stone(0.55, y, i * 3.05, 1.25, 0.8, 1.14, 0xead9bd);
  }
  stone(0.3, 3.2, 0, 0.7, 6.4, 15, 0x363d45);
  for (let i = -2; i <= 2; i++) stone(1.6, 3.2, i * 3.4, 1.2, 6.4, 1, 0xe8d8b7);
  stone(1.6, 6.5, 0, 3.7, 0.7, 16, 0x847766);
  const label = document.createElement("canvas");
  label.width = 640;
  label.height = 112;
  const context = label.getContext("2d");
  context.fillStyle = "#314042";
  context.fillRect(0, 0, 640, 112);
  context.fillStyle = "#f8e5bc";
  context.font = "bold 78px sans-serif";
  context.textAlign = "center";
  context.fillText("大 阪 府 庁", 320, 85);
  const plaque = new T.Mesh(
    new T.PlaneGeometry(8, 1.4),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(label) }),
  );
  plaque.rotation.y = Math.PI / 2;
  plaque.position.set(1.4, 8.2, 0);
  entrance.add(plaque);
  const blocks = new Map();
  for (const row of features) {
    const p = row[2],
      x = Math.floor(p[0] / 1600),
      y = Math.floor(p[1] / 1600),
      key = x + "," + y;
    if (!blocks.has(key))
      blocks.set(key, { x: x * 160 + 80, y: y * 160 + 80, rows: [] });
    blocks.get(key).rows.push(row);
  }
  const mat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  detail(mat);
  function bake(rows) {
    const pos = [],
      colors = [],
      indices = [],
      color = new T.Color();
    function vertex(x, h, y, c) {
      pos.push(x, h, -y);
      color.set(c);
      colors.push(color.r, color.g, color.b);
    }
    function quad(a, b, c, d, col) {
      const i = pos.length / 3;
      for (const p of [a, b, c, d]) vertex(...p, col);
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    for (const [name, height, p, tri] of rows) {
      const h = height / 10,
        gov = name === "大阪府庁舎",
        base = pos.length / 3;
      const wall = gov
        ? 0xe6e2d7
        : [0xb6c0cc, 0xe4d8be, 0xb5b2af, 0x9aaab4, 0xd6cdbe][height % 5];
      for (let j = 0; j < p.length; j += 2)
        vertex(p[j] / 10, h, p[j + 1] / 10, h ? 0xa5a9a9 : 0x606978);
      for (let id of tri) indices.push(base + id);
      if (!h) continue;
      for (let j = 0; j < p.length; j += 2) {
        const k = (j + 2) % p.length,
          x = p[j] / 10,
          y = p[j + 1] / 10,
          X = p[k] / 10,
          Y = p[k + 1] / 10,
          len = Math.hypot(X - x, Y - y);
        quad([x, 0, y], [X, 0, Y], [X, h, Y], [x, h, y], wall);
        if (gov) {
          for (const [bottom, top, col] of [
            [0, 4.3, 0xa09b94],
            [4.3, 4.55, 0xd2cbc1],
            [33.7, 34.3, 0xece8dc],
            [39.8, 40.5, 0xb6b2a8],
          ]) {
            const band = (f, z) => [
              x + (X - x) * f - ((Y - y) * 0.024) / len,
              z,
              y + (Y - y) * f + ((X - x) * 0.024) / len,
            ];
            quad(
              band(0, bottom),
              band(1, bottom),
              band(1, top),
              band(0, top),
              col,
            );
          }
        }
        if (len < 2.4) continue;
        const count = Math.min(
            26,
            Math.max(1, Math.round(h / (gov ? 5 : 3.8))),
          ),
          floor = h / count;
        function at(f, z) {
          return [
            x + (X - x) * f - ((Y - y) * 0.045) / len,
            z,
            y + (Y - y) * f + ((X - x) * 0.045) / len,
          ];
        }
        for (let l = 0; l < count; l++) {
          const low = (l + 0.27) * floor,
            top = (l + 0.81) * floor;
          quad(
            at(0.06, low),
            at(0.94, low),
            at(0.94, top),
            at(0.06, top),
            gov ? 0x35495d : 0x415e74,
          );
        }
        if (len > 5) {
          const n = Math.ceil(len / (gov ? 2.8 : 4));
          for (let i = 1; i < n; i++) {
            const f = i / n,
              w = (gov ? 0.48 : 0.14) / len;
            const pillar = (f, z) => {
              let a = at(f, z);
              a[0] -= ((Y - y) * 0.06) / len;
              a[2] += ((X - x) * 0.06) / len;
              return a;
            };
            quad(
              pillar(f - w, 0),
              pillar(f + w, 0),
              pillar(f + w, h),
              pillar(f - w, h),
              wall,
            );
          }
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  const active = new Set();
  function locate(m) {
    const [x, y] = point(m),
      a = bearing(m);
    locate.origin = [x, y, a];
    group.rotation.y = a;
    group.position.set(
      -x * Math.cos(a) + y * Math.sin(a),
      0,
      x * Math.sin(a) + y * Math.cos(a),
    );
    for (const block of active)
      if (Math.hypot(block.x - x, block.y - y) > 490) {
        block.mesh.geometry.dispose();
        group.remove(block.mesh);
        block.mesh = null;
        active.delete(block);
      }
    for (const block of blocks.values())
      if (!block.mesh && Math.hypot(block.x - x, block.y - y) < 400) {
        block.mesh = bake(block.rows);
        active.add(block);
      }
    return (delta, lateral = 0) => {
      const [u, v] = point(m + delta),
        b = bearing(m + delta);
      return [
        (u - x) * Math.cos(a) -
          (v - y) * Math.sin(a) +
          lateral * Math.cos(b - a),
        (u - x) * Math.sin(a) +
          (v - y) * Math.cos(a) -
          lateral * Math.sin(b - a),
        a - b,
      ];
    };
  }
  locate.water = landscape(group, point, bearing);
  locate.bearing = bearing;
  return locate;
}
