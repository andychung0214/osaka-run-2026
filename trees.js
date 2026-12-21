import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export function canopy() {
  let state = 38;
  const random = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  for (let j = 0; j < 62; j++) {
    const a = random() * 6.28,
      r = 96 * Math.sqrt(random()),
      x = 128 + Math.sin(a) * r,
      y = 128 + Math.cos(a) * r;
    const l = 0.23 + 0.21 * random() + 0.15 * (1 - y / 256);
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle =
        "hsl(" +
        (65 + random() * 36) +
        " 32% " +
        (l * 100 + random() * 22) +
        "%)";
      ctx.beginPath();
      ctx.ellipse(
        x + random() * 50 - 25,
        y + random() * 50 - 25,
        2.5 + random() * 3.4,
        1 + random() * 1.4,
        random() * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  const map = new T.CanvasTexture(c);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  const geometry = mergeGeometries(
    Array.from({ length: 5 }, (_, i) =>
      new T.PlaneGeometry(2.15, 2.12, 2, 2)
        .rotateX((random() - 0.5) * 1.2)
        .rotateY((i * Math.PI) / 6)
        .translate(
          (random() - 0.5) * 0.54,
          (random() - 0.5) * 0.52,
          (random() - 0.5) * 0.58,
        ),
    ),
  );

  // Shade the crown as a volume instead of lighting every card as a flat sheet.
  const shade = [];
  for (let i = 0; i < geometry.attributes.position.count; i++) {
    const pos = new T.Vector3().fromBufferAttribute(
      geometry.attributes.position,
      i,
    );
    const value = 0.75 + 0.19 * pos.y + 0.09 * pos.length();
    shade.push(value, value, 0.94 * value);
    pos.y += 0.62;
    pos.normalize();
    geometry.attributes.normal.setXYZ(i, pos.x, pos.y, pos.z);
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    alphaToCoverage: true,
    map,
    alphaTest: 0.39,
    side: T.DoubleSide,
  });
  const batch = new T.InstancedMesh(geometry, material, 620);
  const breeze = { value: 0 };
  batch.userData.wind = breeze;
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map,
    alphaTest: 0.42,
    side: T.DoubleSide,
  });
  batch.customDepthMaterial = depth;
  for (const mat of [material, depth])
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.wind = breeze;
      shader.vertexShader =
        "uniform float wind;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ntransformed.x += (.016+.012*position.y)*sin(wind*1.8+instanceMatrix[3].x*.35+position.y*2.);",
        );
    };
  return batch;
}

// Trunk, scaffold limbs and leaf masses share the same deterministic branch tips.
// Store their orientation in East/North space so turns do not rotate the trees.
export function streetTrees(city, leaf) {
  const bark = new T.InstancedMesh(
    new T.CylinderGeometry(0.54, 1, 1, 7),
    new T.MeshLambertMaterial(),
    2400,
  );
  bark.frustumCulled = false;
  bark.castShadow = bark.receiveShadow = true;
  city.add(bark);
  const up = new T.Vector3(0, 1, 0),
    obj = new T.Object3D(),
    color = new T.Color(),
    axis = new T.Vector3();
  const rand = (n) => Math.abs(Math.sin(n * 713.618) * 34952) % 1;
  function branch(a, b, r, c) {
    axis.subVectors(b, a);
    obj.scale.set(r, axis.length() + 0.025, r);
    obj.quaternion.setFromUnitVectors(up, axis.normalize());
    obj.position.lerpVectors(a, b, 0.5);
    obj.updateMatrix();
    bark.setMatrixAt(bark.count, obj.matrix);
    bark.setColorAt(bark.count++, color.set(c));
  }
  function tree(x, z, angle, seed, dense) {
    const dist = x * x + z * z,
      near = dist < 58 * 58;
    if (dist > 185 * 185 || leaf.count > 612 || bark.count > 2370) return;
    const scale = 0.82 + rand(seed) * 0.53;
    const at = (r, h, a) =>
      new T.Vector3(
        x + Math.sin(a) * r * scale,
        h * scale,
        z + Math.cos(a) * r * scale,
      );
    const root = at(0, 0, 0),
      waist = at(0.1, 2.46, angle),
      tip = at(0.25, 5.45, angle);
    const brown = rand(seed + 3) > 0.43 ? 0x5b5147 : 0x53473b;
    branch(root, waist, 0.224 * scale, brown);
    branch(waist, tip, 0.147 * scale, brown);
    const deciduous = !dense && rand(seed - 21) < 0.22;
    const n = near ? 5 : 3;
    for (let j = 0; j < n; j++) {
      const a = angle + j * 2.4 + rand(seed + j) * 0.56;
      const h = 4.24 + 1.72 * rand(seed + 21 + j);
      const base = waist.clone().lerp(tip, j * 0.105),
        elbow = at(0.87, h - 0.89, a - 0.17),
        end = at(1.56, h, a);
      branch(base, elbow, 0.102 * scale, brown);
      branch(elbow, end, 0.069 * scale, brown);
      if (near) {
        branch(elbow, at(1.68, h + 0.6, a - 0.59), 0.039 * scale, brown);
        branch(end, at(2.31, h + 0.77, a - 0.21), 0.032 * scale, brown);
        branch(end, at(1.93, h + 0.93, a + 0.31), 0.03 * scale, brown);
      }
      if (deciduous && near && j % 2 !== 0) continue;
      const size = scale * (near ? 1.38 : 1.71) * (deciduous ? 0.74 : 1);
      obj.position.copy(end);
      obj.position.y += 0.32 * scale;
      obj.rotation.set(0, a, 0.42 * (rand(j + seed) - 0.5));
      obj.scale.set(size, size * (0.92 + rand(seed + 11 + j) * 0.55), size);
      obj.updateMatrix();
      leaf.setMatrixAt(leaf.count, obj.matrix);
      color.set(
        [0xa5bd88, 0x85ad8c, 0xe1ce8b, 0xc3cf9a][
          Math.floor(rand(seed + 19) * 4)
        ],
      );
      leaf.setColorAt(
        leaf.count++,
        color.multiplyScalar(0.81 + 0.36 * rand(j + seed + 1)),
      );
    }
  }
  return (rows, east, north, bearing, m, end, local) => {
    bark.count = leaf.count = 0;
    const cs = Math.cos(bearing),
      sn = Math.sin(bearing);
    for (const [u, v] of rows) {
      if (
        (u > 100 && u < 348 && v > 1213 && v < 1306) ||
        (u > 34 && u < 151 && v > 496 && v < 591) ||
        (m < 58 && v < 52 && v > 0)
      )
        continue;
      const dx = u - east,
        dy = v - north;
      tree(
        dx * cs - dy * sn,
        -dx * sn - dy * cs,
        bearing + u,
        u + v * 0.09,
        false,
      );
    }
    if (end - m < 225) {
      // Illustrative park vegetation around the finish enclosure.
      const [x, z, a] = local(end - m);
      for (let j = -9; j <= 9; j++) {
        const offset = j * 3.3,
          d = -42 - rand(j + 87) * 15;
        tree(
          x + offset * Math.cos(a) + d * Math.sin(a),
          -z - offset * Math.sin(a) + d * Math.cos(a),
          a + j,
          j + 86,
          true,
        );
      }
      for (let j = 0; j < 62; j++) {
        const row = Math.floor(j / 2),
          side = j % 2 === 0 ? 1 : -1,
          offset = side * (13 + rand(j) * 9),
          d = 110 - row * 5.5;
        tree(
          x + offset * Math.cos(a) + d * Math.sin(a),
          -z - offset * Math.sin(a) + d * Math.cos(a),
          a + j,
          j + 75,
          true,
        );
      }
    }
    bark.instanceMatrix.needsUpdate = true;
    if (bark.instanceColor) bark.instanceColor.needsUpdate = true;
  };
}
