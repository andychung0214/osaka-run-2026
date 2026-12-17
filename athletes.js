import * as T from "three";
import data from "./body14.json";
import { knit } from "./fabric";
const V = (...p) => new T.Vector3(...p),
  rest = data.rest.map((p) => V(...p));
const attribute = (a, n) => new T.Float32BufferAttribute(a, n);
const geometry = new T.BufferGeometry(),
  positions = data.positions.map((n) => n / 10000),
  uv = [],
  cloth = [];
const clamp = T.MathUtils.clamp;
for (let i = 0; i < data.zone.length; i++) {
  let [x, y, z] = positions.slice(i * 3, i * 3 + 3);
  const a = Math.atan2(x, z),
    mid = Math.abs(x) < 0.22 && y > 0.055 && y < 0.55;
  // Relax the jersey and waistband over the chest and hips.
  if (mid) {
    const w = 0.17 + 0.04 * clamp((y - 0.24) * 4, 0, 1),
      d = 0.136;
    const r = Math.hypot(x / w, z / d);
    const k =
      1 + Math.max(0, 1 / Math.max(0.65, r) - 1) * clamp((0.56 - y) * 13, 0, 1);
    x *= k;
    z *= k;
  }
  if (y > 0.6 && y < 0.69 && Math.abs(x) < 0.095) x *= 1.12;
  if (Math.abs(x) > 0.24 && y > 0.26 && y < 0.46) {
    const r = T.MathUtils.clamp((y - 0.26) / 0.2, 0, 1);
    const center = 0.115 * (1 - r);
    z = center + (z - center) * 1.17;
  }
  if (Math.abs(x) > 0.438 && y < 0.232) {
    const f = clamp((z - 0.21) / 0.085, 0, 1);
    z -= 0.092 * f * f;
    y += f * 0.023;
    x *= 1 - 0.058 * f;
  }
  if (y < -0.65) {
    z *= 0.88;
    y = Math.max(-0.817, y);
  }
  positions.splice(i * 3, 3, x, y, z);
  uv.push(a / 6.283, y);
  cloth.push(mid ? clamp(1 - Math.abs(y - 0.16) * 4, 0, 1) : 0);
}
geometry.setIndex(data.indices);
geometry.setAttribute("position", attribute(positions, 3));
geometry.setAttribute("uv", attribute(uv, 2));
geometry.setAttribute("drape", attribute(cloth, 1));
geometry.setAttribute("skinIndex", new T.Uint16BufferAttribute(data.joints, 4));
geometry.setAttribute(
  "skinWeight",
  attribute(
    data.weights.map((w) => w / 10000),
    4,
  ),
);
geometry.computeVertexNormals();
const fabric = knit();
const basis = rest.map((p, i) => {
  let target = rest[i + 1];
  if (i === 2) target = p.clone().add(V(0, 0.15, 0));
  if (i === 5 || i === 11) target = V(...data.finger);
  if (i === 8 || i === 14) target = V(...data.toes);
  if (i === 11 || i === 14) target.x *= -1;
  return target.clone().sub(p);
});
function make(city) {
  const geo = new T.BufferGeometry();
  for (const [name, attr] of Object.entries(geometry.attributes))
    geo.setAttribute(name, attr);
  geo.setIndex(geometry.index);
  const colors = attribute(new Float32Array(positions.length), 3);
  geo.setAttribute("color", colors);
  const displacement = new Float32Array(12),
    speed = new Float32Array(12),
    force = new Float32Array(12);
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.76,
    side: T.DoubleSide,
  });
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  for (const m of [mat, depth])
    m.onBeforeCompile = (s) => {
      s.uniforms.hem = { value: displacement };
      s.vertexShader =
        "attribute float drape; uniform float hem[12]; varying vec3 textile;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `
 #include <begin_vertex>
 float sector=fract(atan(position.x,position.z)/6.2831853)*12.;
 int k=int(floor(sector))%12;
 float ripple=mix(hem[k],hem[(k+1)%12],fract(sector));
 transformed.xz+=normalize(position.xz+vec2(.00001))*drape*(.007+ripple+.005*sin(sector*6.283+position.y*18.));
 transformed.y+=drape*ripple*.5;
 textile=vec3(uv,drape);`,
        );
      if (m === mat) {
        s.uniforms.weave = { value: fabric.map };
        s.fragmentShader =
          "uniform sampler2D weave; varying vec3 textile;\n" +
          s.fragmentShader.replace(
            "#include <color_fragment>",
            `
 #include <color_fragment>
 diffuseColor.rgb*=mix(1.,texture2D(weave,textile.xy*vec2(8.,7.)).r*1.12,textile.z);
 `,
          );
      }
    };
  const body = new T.SkinnedMesh(geo, mat),
    bones = rest.map((p) => {
      const b = new T.Bone();
      b.position.copy(p);
      body.add(b);
      return b;
    });
  body.bind(new T.Skeleton(bones));
  if (!geometry.userData.normalized) {
    body.normalizeSkinWeights();
    geometry.userData.normalized = true;
  }
  body.customDepthMaterial = depth;
  body.castShadow = body.receiveShadow = true;
  body.frustumCulled = false;
  city.add(body);
  let previous,
    identity,
    prevY = 0;
  function tint(id, shirt, shorts, shoe, coat) {
    if (identity === id) return;
    identity = id;
    previous = undefined;
    speed.fill(0);
    displacement.fill(0);
    const palette = [
      0xffffff,
      shirt,
      shorts,
      0xf2f5f4,
      Math.abs(id) % 3 ? 0x221914 : 0x382620,
      shoe,
    ].map((n) => new T.Color(n));
    const c = new T.Color();
    for (let i = 0; i < data.zone.length; i++) {
      const x = positions[3 * i],
        y = positions[3 * i + 1];
      let z = data.zone[i];
      if (coat && y < -0.12 && y > -0.69) z = 2;
      if (Math.abs(x) > 0.21 && y > 0.404 && y < 0.53) z = 1;
      if (coat && Math.abs(x) > 0.22 && y > 0.269 && y < 0.5) z = 1;
      c.copy(palette[z]);
      if (z === 0)
        c.setRGB(
          ...data.skin.slice(i * 3, i * 3 + 3).map((n) => n / 255),
          T.SRGBColorSpace,
        ).multiplyScalar([1.1, 0.78, 1.32, 0.94][Math.abs(id) % 4]);
      if (z === 2 && Math.abs(x) > 0.166) c.multiplyScalar(1.75);
      if (z === 1) {
        if (Math.abs(x) > 0.153 && y < 0.4) c.multiplyScalar(0.56);
        if (y < 0.116 || y > 0.524) c.multiplyScalar(0.65);
        if (Math.abs(x) > 0.18 && y > 0.488 && y < 0.505) c.set(0xf3f2e8);
      }
      if (z === 4 && y < 0.677) c.copy(palette[0]).multiplyScalar(0.36);
      if (z === 5 && y < -0.795) c.set(0xf2f4ed);
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    colors.needsUpdate = true;
  }
  function pose(points, t) {
    const y = points[0].y;
    // A closed row of damped spring masses coupled along the jersey hem.
    let dt = previous === undefined ? 0 : clamp(t - previous, 0, 0.09);
    const kick = dt > 0 ? clamp((y - prevY) / dt, -1.2, 1.2) : 0;
    previous = t;
    prevY = y;
    while (dt > 0) {
      const h = Math.min(dt, 1 / 120);
      dt -= h;
      for (let i = 0; i < 12; i++)
        force[i] =
          95 *
            (displacement[(i + 11) % 12] +
              displacement[(i + 1) % 12] -
              2 * displacement[i]) -
          175 * displacement[i] -
          9 * speed[i] +
          kick * 2 * Math.cos(i * 0.524) +
          0.51 * Math.sin(i * 2 + t * 8);
      for (let i = 0; i < 12; i++) {
        speed[i] += force[i] * h;
        displacement[i] = clamp(displacement[i] + speed[i] * h, -0.008, 0.023);
      }
    }
    for (let i = 0; i < bones.length; i++) {
      const b = bones[i],
        p = points[i],
        end =
          i === 2
            ? points[15]
            : i === 5
              ? points[16]
              : i === 8
                ? points[17]
                : i === 11
                  ? points[18]
                  : i === 14
                    ? points[19]
                    : points[i + 1];
      b.position.copy(p);
      const d = end.clone().sub(p);
      b.quaternion.setFromUnitVectors(
        basis[i].clone().normalize(),
        d.normalize(),
      );
      if (i === 0)
        b.rotateY(
          Math.atan2(points[9].z - points[3].z, points[3].x - points[9].x),
        );
    }
  }
  return { body, pose, tint };
}
export function athletes(city, limit) {
  const pool = [];
  let used = 0;
  return {
    reset() {
      used = 0;
      for (const a of pool) a.body.visible = false;
    },
    draw(id, x, z, yaw, size, shirt, shorts, shoes, points, t, coat = false) {
      if (used >= limit) return false;
      const actor = (pool[used++] ??= make(city));
      actor.body.visible = true;
      actor.body.position.set(x, 0, z);
      actor.body.rotation.y = yaw;
      actor.body.scale.setScalar(size);
      actor.tint(id, shirt, shorts, shoes, coat);
      actor.pose(points, t);
      return true;
    },
  };
}
export function runningBones(pose) {
  const sample = (name) => {
    const [x, y, z] = pose(name);
    return V(-x, y + 0.026, z);
  };
  const hip = sample("lhipjoint").lerp(sample("rhipjoint"), 0.5);
  const neck = sample("lowerneck");
  const head = sample("head");
  head.y -= 0.072;
  neck.y += 0.03;
  const points = [hip, neck, head];
  const tips = [];
  for (const side of ["l", "r"]) {
    const p = (name) => sample(side + name);
    const ankle = p("tibia");
    ankle.y = Math.max(0.097, ankle.y);
    points.push(
      p("clavicle"),
      p("humerus"),
      p("wrist"),
      p("hipjoint"),
      p("femur"),
      ankle,
    );
    tips.push(p("fingers"), p("toes"));
  }
  return [...points, points[2].clone().add(V(0, 0.1, 0)), ...tips];
}
export function cheeringBones(arms) {
  const p = [V(0, 0.87, 0), V(0, 1.412, 0), V(0, 1.53, 0)],
    tips = [];
  for (const j of [-1, 1]) {
    const [elbow, hand] = arms[j];
    p.push(
      V(0.168 * j, 1.36, 0),
      elbow,
      hand,
      V(0.097 * j, 0.85, 0),
      V(0.117 * j, 0.458, 0.044),
      V(0.124 * j, 0.079, 0.012),
    );
    tips.push(hand.clone().lerp(elbow, -0.2), V(0.12 * j, 0.035, 0.19));
  }
  return [...p, V(0, 1.64, 0), ...tips];
}
