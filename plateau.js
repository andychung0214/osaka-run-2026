import { clearance } from "./clearance.mjs";
import { atlas, replaced } from "./atlas";
import { survey } from "./survey";
import { facade, storefronts } from "./facades";
import { landscape } from "./crossings";
import { detail } from "./materials";
import * as T from "three";
import features from "./city.json";
export function buildCity(city, route, value, refresh) {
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
  const updateSurvey = survey(group, refresh, point, bearing);
  facade(group, refresh);
  const shops = storefronts(group);
  const blocks = new Map();
  const updateAtlas = atlas(group, refresh);
  for (const [index, row] of features.entries()) {
    if (replaced.has(index)) continue;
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
          const low = (l + (l === 0 ? 0.085 : 0.27)) * floor,
            top = (l + 0.81) * floor;
          quad(
            at(0.06, low),
            at(0.94, low),
            at(0.94, top),
            at(0.06, top),
            gov ? 0x35495d : 0x415e74,
          );
        }
        if (len > 5 && Math.abs(x) < 1400 && Math.abs(y) < 3000) {
          function ledge(f, z, d) {
            const p = at(f, z);
            p[0] -= ((Y - y) * d) / len;
            p[2] += ((X - x) * d) / len;
            return p;
          }
          const lip = height % 3 === 0 ? 0.38 : 0.145;
          for (let l = 1; l < count; l++) {
            const z = (l + 0.27) * floor;
            quad(
              ledge(0.04, z, 0),
              ledge(0.96, z, 0),
              ledge(0.96, z, lip),
              ledge(0.04, z, lip),
              0xc6c8c7,
            );
            quad(
              ledge(0.04, z - 0.105, lip),
              ledge(0.96, z - 0.105, lip),
              ledge(0.96, z, lip),
              ledge(0.04, z, lip),
              0x888b8a,
            );
          }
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

  const clear = clearance(features);
  function space(m, side, radius) {
    const [x, y] = point(m),
      a = bearing(m);
    return clear(x + side * Math.cos(a), y - side * Math.sin(a), radius);
  }
  const active = new Set();
  function locate(m) {
    const [x, y] = point(m),
      a = bearing(m);
    updateSurvey(m);
    shops(x, y);
    updateAtlas(x, y);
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
    const local = (delta, lateral = 0) => {
      const [u, v] = point(m + delta),
        b = bearing(Math.min(end, m + delta));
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
    local.space = space;
    return local;
  }
  locate.inspect = updateAtlas.inspect;
  locate.water = landscape(group, point, bearing);
  locate.bearing = bearing;
  return locate;
}
