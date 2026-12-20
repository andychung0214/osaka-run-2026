import { Vector3, MathUtils } from "three";
// Cast from behind the rest pose. Each paper vertex follows three shirt
// vertices, including bone blending, body shape and simulated outer fabric.
export function bindPaper(surface, positions, data) {
  const anchors = [],
    vertices = new Map();
  function vertex(i) {
    if (!vertices.has(i)) {
      const rest = new Vector3().fromArray(positions, i * 3),
        w = [];
      for (let k = 4 * i; k < 4 * i + 4; k++)
        if (data.weights[k]) w.push([data.joints[k], data.weights[k]]);
      const sum = w.reduce((n, b) => n + b[1], 0);
      vertices.set(i, {
        i,
        rest,
        posed: new Vector3(),
        weights: w.map(([j, v]) => [j, v / sum]),
        trunk:
          (1 - MathUtils.smoothstep(Math.abs(rest.x), 0.17, 0.25)) *
          MathUtils.smoothstep(rest.y, -0.14, 0.07) *
          (1 - MathUtils.smoothstep(rest.y, 0.42, 0.57)),
      });
    }
    return vertices.get(i);
  }
  for (let k = 0; k < surface.count; k++) {
    const x = -surface.getX(k) * 0.9,
      y = 0.365 + surface.getY(k) * 0.9;
    let best = Infinity,
      triangle;
    for (let j = 0; j < data.indices.length; j += 3) {
      const a = data.indices[j],
        b = data.indices[j + 1],
        c = data.indices[j + 2];
      if (data.zone[a] !== 1) continue;
      const i = a * 3,
        m = b * 3,
        n = c * 3,
        dx = x - positions[i],
        dy = y - positions[i + 1];
      const ux = positions[m] - positions[i],
        uy = positions[m + 1] - positions[i + 1],
        vx = positions[n] - positions[i],
        vy = positions[n + 1] - positions[i + 1],
        det = ux * vy - uy * vx;
      if (Math.abs(det) < 1e-10) continue;
      const u = (dx * vy - dy * vx) / det,
        v = (dy * ux - dx * uy) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue;
      const z =
        positions[i + 2] * (1 - u - v) +
        positions[m + 2] * u +
        positions[n + 2] * v;
      if (z < best) {
        best = z;
        triangle = [a, b, c, u, v];
      }
    }
    if (!triangle) throw Error("Missing jersey surface at " + k);
    const [a, b, c, u, v] = triangle;
    anchors.push([vertex(a), vertex(b), vertex(c), u, v]);
  }
  const local = new Vector3(),
    temp = new Vector3(),
    p = new Vector3(),
    origin = data.rest.map((r) => new Vector3(...r));
  return function fit(bones, shift, shape, geometry, phase) {
    for (const { rest, posed, i, weights, trunk } of vertices.values()) {
      local.copy(rest);
      local.x *= 1 + shape * trunk;
      local.z *= 1 + shape * trunk * 0.7;
      posed.fromArray(shift, 3 * i);
      for (const [j, w] of weights)
        posed.addScaledVector(
          temp
            .subVectors(local, origin[j])
            .applyQuaternion(bones[j].quaternion)
            .add(bones[j].position),
          w,
        );
    }
    const paper = geometry.attributes.position;
    anchors.forEach(([a, b, c, u, v], k) => {
      p.copy(a.posed)
        .multiplyScalar(1 - u - v)
        .addScaledVector(b.posed, u)
        .addScaledVector(c.posed, v);
      const freeEdge = (0.076 - surface.getY(k)) / 0.152;
      const clearance =
        0.007 +
        0.003 * freeEdge * (1 + Math.sin(phase * 2 + surface.getX(k) * 35));
      paper.setXYZ(k, -p.x, p.y, -p.z + clearance);
    });
    paper.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}
