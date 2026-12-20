import * as T from "three";
export function bodyShape(data) {
  const positions = data.positions.map((n) => n / 10000),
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
        1 +
        Math.max(0, 1 / Math.max(0.65, r) - 1) * clamp((0.56 - y) * 13, 0, 1);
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
    cloth.push([1, 2].includes(data.zone[i]) ? 1 : 0);
  }
  return { positions, uv, cloth };
}
export function trunkWeight(rest) {
  return (
    (1 - T.MathUtils.smoothstep(Math.abs(rest.x), 0.17, 0.25)) *
    T.MathUtils.smoothstep(rest.y, -0.14, 0.07) *
    (1 - T.MathUtils.smoothstep(rest.y, 0.42, 0.57))
  );
}
