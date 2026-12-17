import * as T from "three";
import water from "./water.json";
export const spans = [
  [566, 660.5, "寝屋川橋"],
  [1790, 2010, "桜宮橋"],
  [6345, 6428, "天神橋・北"],
  [6455, 6527, "天神橋・南"],
  [6698, 6768],
  [7640, 7712, "淀屋橋"],
  [8380, 8446],
  [11518, 11548],
  [13575, 13670, "大正橋"],
  [13712, 13790],
  [20204, 20280],
  [20334, 20430, "大正橋"],
  [36580, 36610],
  [40612, 40660],
  [43006, 43070, "新鴫野橋"],
];
export function landscape(group, point, bearing) {
  const land = new T.Shape();
  land.moveTo(-7500, -7000);
  land.lineTo(7500, -7000);
  land.lineTo(7500, 5000);
  land.lineTo(-7500, 5000);
  land.closePath();
  const rim = [];
  for (const ring of water) {
    const path = new T.Path(ring.map(([x, y]) => new T.Vector2(x, y)));
    land.holes.push(path);
    for (let i = 1; i < ring.length; i++) {
      const [x, y] = ring[i - 1],
        [u, v] = ring[i];
      rim.push(x, 0, -y, u, 0, -v, u, -5, -v, x, 0, -y, u, -5, -v, x, -5, -y);
    }
  }
  const edge = new T.BufferGeometry();
  edge.setAttribute("position", new T.Float32BufferAttribute(rim, 3));
  edge.computeVertexNormals();
  group.add(
    new T.Mesh(
      edge,
      new T.MeshLambertMaterial({ color: 0x787976, side: T.DoubleSide }),
    ),
  );
  function plane(geo, mat, y) {
    const mesh = new T.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = y;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  plane(
    new T.ShapeGeometry(land),
    new T.MeshLambertMaterial({ color: 0x9da58c, side: T.DoubleSide }),
    -0.07,
  );
  const clock = { value: 0 };
  const river = new T.MeshPhongMaterial({ color: 0x468495, shininess: 45 });
  river.onBeforeCompile = (s) => {
    s.uniforms.phase = clock;
    s.fragmentShader =
      "uniform float phase;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec2 w=vMapUv*19000.;
float wave=sin(w.y*6.+phase+sin(w.x*2.))+sin(w.x*1.7+w.y*11.-phase*1.4);
diffuseColor.rgb+=vec3(.17,.28,.32)*smoothstep(1.2,2.,wave);`.replace(
          "vMapUv",
          "vUv",
        ),
      );
  };
  river.defines = { USE_UV: "" };
  plane(new T.PlaneGeometry(19000, 19000), river, -4);
  const beams = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.55, metalness: 0.18 }),
    9000,
  );
  const obj = new T.Object3D(),
    axis = new T.Vector3(0, 1, 0);
  beams.count = 0;
  function pos(m, s, h) {
    const [x, y] = point(m),
      a = bearing(m);
    return new T.Vector3(x + s * Math.cos(a), h, -y + s * Math.sin(a));
  }
  function beam(a, b, w, d, col) {
    const dir = b.clone().sub(a);
    obj.position.lerpVectors(a, b, 0.5);
    obj.scale.set(w, dir.length() + 0.018, d);
    obj.quaternion.setFromUnitVectors(axis, dir.normalize());
    obj.updateMatrix();
    beams.setMatrixAt(beams.count, obj.matrix);
    beams.setColorAt(beams.count++, new T.Color(col));
  }
  // OSM way 435673526, coordinates relative to the GPX origin.
  const walkway = [
    [135.52195, 34.691641],
    [135.521974, 34.691657],
    [135.522077, 34.691547],
    [135.522072, 34.691527],
    [135.522168, 34.69137],
    [135.522323, 34.690699],
  ].map(
    ([lon, lat]) =>
      new T.Vector3(
        (lon - 135.52055064) * 91400,
        5.55,
        (34.68629437 - lat) * 111200,
      ),
  );
  // North approach follows the mapped footway towards 135.521756, 34.691925.
  const descent = new T.Vector3(-0.194 * 91.4, 0, -0.284 * 111.2).normalize();
  const lateral = descent.clone().cross(axis);
  const stair = (n, s, h) =>
    walkway[0]
      .clone()
      .addScaledVector(descent, n * 0.34 + (n >= 17 ? 1.6 : 0))
      .addScaledVector(axis, 0.22 - n * 0.17 + h)
      .addScaledVector(lateral, s);
  for (let n = 0; n <= 33; n++) {
    beam(stair(n, -1.12, -0.12), stair(n, 1.12, -0.12), 0.33, 0.33, 0xa9b2af);
    if (n === 16)
      for (let i = 1; i <= 5; i++)
        beam(
          stair(n, -1.12, -0.12).addScaledVector(descent, 0.32 * i),
          stair(n, 1.12, -0.12).addScaledVector(descent, 0.32 * i),
          0.34,
          0.34,
          0xa9b2af,
        );
    for (const s of [-1.05, 1.05]) {
      if (n % 3 === 0)
        beam(stair(n, s, 0), stair(n, s, 1), 0.075, 0.075, 0x7a9798);
      if (n < 33)
        beam(stair(n, s, 1), stair(n + 1, s, 1), 0.092, 0.092, 0xa9bdbe);
    }
  }
  for (let i = 1; i < walkway.length; i++) {
    const a = walkway[i - 1],
      b = walkway[i],
      length = a.distanceTo(b);
    const across = b.clone().sub(a).cross(axis).normalize();
    function at(t, s, h) {
      return a
        .clone()
        .lerp(b, t)
        .addScaledVector(across, s)
        .addScaledVector(axis, h);
    }
    for (let j = -3; j <= 3; j++)
      beam(at(0, j * 0.43, 0), at(1, j * 0.43, 0), 0.46, 0.46, 0x819996);
    for (let s of [-1.44, 1.44]) {
      for (let h of [0.33, 0.9, 1.38])
        beam(at(0, s, h), at(1, s, h), 0.09, 0.09, 0xcbd8d5);
      const count = Math.ceil(length / 1.35);
      for (let j = 0; j <= count; j++)
        beam(
          at(j / count, s, 0.18),
          at(j / count, s, 1.38),
          0.065,
          0.065,
          0xa9b8b4,
        );
    }
    const piers = Math.ceil(length / 23);
    for (let j = 0; j < piers; j++)
      beam(at(j / piers, 0, -6), at(j / piers, 0, 0), 0.85, 0.85, 0x8a958f);
  }
  beam(
    walkway.at(-1),
    walkway.at(-1).clone().addScaledVector(axis, -6),
    0.85,
    0.85,
    0x8a958f,
  );
  // Pair of signs visible from the footbridge in Katamachi. Approximate placement.
  const post = 742;
  beam(pos(post, -7.7, 0), pos(post, -7.7, 3.8), 0.11, 0.11, 0x616367);
  beam(pos(post, -7.7, 3.62), pos(post, -6.8, 3.62), 0.08, 0.08, 0x747777);
  for (const limit of [false, true]) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#c33134";
    ctx.fillRect(0, 0, 256, 256);
    ctx.beginPath();
    ctx.arc(128, 128, 105, 0, 2 * Math.PI);
    ctx.fillStyle = limit ? "#fdfbf1" : "#12408b";
    ctx.fill();
    if (limit) {
      ctx.fillStyle = "#113d72";
      ctx.font = "bold 124px Arial";
      ctx.textAlign = "center";
      ctx.fillText("50", 128, 170);
    } else {
      ctx.lineWidth = 22;
      ctx.strokeStyle = "#c33134";
      ctx.beginPath();
      ctx.moveTo(44, 44);
      ctx.lineTo(212, 212);
      ctx.stroke();
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const disc = new T.Mesh(
      new T.CircleGeometry(0.39, 48),
      new T.MeshStandardMaterial({ map, roughness: 0.62 }),
    );
    disc.position.copy(pos(post - 0.1, limit ? -6.82 : -7.7, 3.62));
    disc.rotation.y = -bearing(post);
    disc.castShadow = true;
    group.add(disc);
  }
  const deck = [];
  for (const [start, end] of spans) {
    const silver = start === 1790,
      width = silver ? 11.5 : start === 566 ? 9.5 : 5.8;
    for (let m = start; m < end; m += 4) {
      const n = Math.min(end, m + 4);
      if (m === start || n === end) {
        const seam = m === start ? start + 0.45 : end - 0.45;
        for (const gap of [-0.09, 0, 0.09]) {
          const u = seam + gap;
          beam(
            pos(u, -width, 0.012),
            pos(u, width, 0.012),
            0.046,
            0.046,
            gap ? 0x999c9c : 0x272d35,
          );
        }
      }
      const [a, b, c, d] = [
        pos(m, -width, -0.015),
        pos(m, width, -0.015),
        pos(n, width, -0.015),
        pos(n, -width, -0.015),
      ];
      for (const pt of [a, b, c, a, c, d]) deck.push(...pt.toArray());
      for (const s of [-width, width]) {
        const at = (u, h) => pos(u, s, h);
        if ((m - start) % 12 === 0) {
          beam(at(m, 0.06), at(m, 0.32), 0.29, 0.29, 0x545a61);
          beam(at(m, 0.93), at(m, 1.02), 0.19, 0.19, 0xefbd65);
        }
        beam(at(m, 0.12), at(n, 0.12), 0.24, 0.24, 0x899092);
        beam(at(m, 0), at(m, 1.24), 0.16, 0.16, 0x586575);
        for (let y of [0.32, 0.66, 1.13])
          beam(at(m, y), at(n, y), 0.095, 0.095, 0xc8d2d4);
        if (start === 566) {
          for (let k = 1; k < 10; k++) {
            const u = m + ((n - m) * k) / 10;
            beam(at(u, 0.13), at(u, 1.1), 0.052, 0.058, 0x929eaa);
          }
          if ((m - start) % 32 === 0) {
            const arc = (t) =>
              pos(m, s * (1 - 0.34 * t), 5.9 + 1.43 * (2 * t - t * t));
            beam(at(m, 0), at(m, 6.91), 0.15, 0.15, 0x317da5);
            for (let i = 0; i < 7; i++)
              beam(arc(i / 7), arc((i + 1) / 7), 0.093, 0.092, 0x408eb4);
            beam(at(m, 6.8), arc(0.76), 0.07, 0.07, 0x408eb4);
            beam(arc(0.86), arc(1.09), 0.16, 0.29, 0xd6e6f3);
          }
        } else if ((m - start) % 32 === 0) {
          beam(at(m, 0), at(m, 6), 0.15, 0.15, 0x344450);
          beam(at(m, 6), pos(m, s * 0.8, 6.4), 0.22, 0.22, 0xf7edce);
        }
      }
    }
  }
  // Parallel eastbound span, independent of the westbound replay line.
  const parallel = (i, s, h) => pos(1836 + i, 24 + s, h);
  for (let i = 0; i < 150; i += 3) {
    const [a, b, c, d] = [
      parallel(i, -10.5, 0),
      parallel(i, 10.5, 0),
      parallel(i + 3, 10.5, 0),
      parallel(i + 3, -10.5, 0),
    ];
    for (const v of [a, b, c, a, c, d]) deck.push(...v.toArray());
    for (const side of [-9.5, 9.5]) {
      const top = (k) =>
        parallel(k, side, 1.2 + 15.1 * (1 - ((k - 75) / 75) ** 2));
      beam(top(i), top(i + 3), 1.2, 0.9, 0xd6dfe3);
      if (i % 15 === 0 && i >= 30 && i <= 120 && side > 0) {
        const other = parallel(i, -side, top(i).y);
        beam(top(i), other, 0.32, 0.32, 0xe3e8eb);
      }
      if (i % 6 === 0)
        beam(parallel(i, side, 0), top(i), 0.075, 0.075, 0x738698);
      beam(
        parallel(i, side, 1),
        parallel(i + 3, side, 1),
        0.15,
        0.15,
        0xb2c1c8,
      );
    }
  }
  for (const side of [-9.4, 9.4]) {
    for (let i = 566; i < 660.5; i += 2) {
      const j = Math.min(i + 2, 660.5);
      beam(pos(i, side, -0.48), pos(j, side, -0.48), 0.54, 1, 0x567275);
      beam(pos(i, side, 0.04), pos(i, side, 1.18), 0.135, 0.135, 0x566466);
    }
    for (const i of [566, 660.5])
      beam(pos(i, side, 0), pos(i, side, 1.5), 0.64, 0.64, 0x898276);
  }
  const deckGeometry = new T.BufferGeometry();
  deckGeometry.setAttribute("position", new T.Float32BufferAttribute(deck, 3));
  deckGeometry.computeVertexNormals();
  const surface = new T.Mesh(
    deckGeometry,
    new T.MeshLambertMaterial({ color: 0x515866, side: T.DoubleSide }),
  );
  surface.receiveShadow = true;
  group.add(surface);
  for (const s of [-10.95, 10.95]) {
    for (let at = 1881; at < 1985; at += 4) {
      beam(pos(at, s, 0.08), pos(at + 4, s, 0.08), 0.3, 0.3, 0xa5acaf);
      for (let j = 0; j < 4; j++)
        beam(pos(at + j, s, 0.18), pos(at + j, s, 1.1), 0.058, 0.058, 0x788994);
    }
  }
  const steel = 0xbcc9d2;
  for (let s of [-7.15, 7.15]) {
    const arch = (i) =>
      pos(1881 + i, s, 1.2 + 15.1 * (1 - ((i - 52) / 52) ** 2));
    for (let i = 0; i <= 104; i += 4) {
      if (i < 104) {
        beam(arch(i), arch(i + 4), 1.32, 1.75, steel);
        for (const delta of [-0.68, 0.68]) {
          const flange = (n) => arch(n).addScaledVector(axis, delta);
          beam(flange(i), flange(i + 4), 1.54, 0.12, 0x9daebd);
        }
      }
      beam(pos(1881 + i, s, 0), arch(i), 0.18, 0.18, 0x98a9bb);
      if (i % 8 === 0 && i >= 16 && i <= 88 && s > 0) {
        const other = arch(i).add(
          pos(1881 + i, -s, 0).sub(pos(1881 + i, s, 0)),
        );
        for (const base of [arch(i), other]) {
          beam(
            base.clone().addScaledVector(axis, -0.53),
            base.clone().addScaledVector(axis, 0.53),
            1.53,
            1.85,
            0x899aa5,
          );
        }
        beam(arch(i), other, 0.46, 0.46, steel);
        if (i < 88) {
          const next = arch(i + 8).add(
            pos(1889 + i, -s, 0).sub(pos(1889 + i, s, 0)),
          );
          beam(arch(i), next, 0.16, 0.16, steel);
          beam(other, arch(i + 8), 0.16, 0.16, steel);
        }
      }
    }
  }
  if (beams.count > 9000) throw Error("bridge instance capacity");
  beams.castShadow = beams.receiveShadow = true;
  group.add(beams);
  return (t) => (clock.value = t);
}
