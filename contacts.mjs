// Ground-plane capsules with height intervals. Rebuild the broad phase after
// each projection: a compression wave may put previously distant people in contact.
// Remember only offsets from the route, never absolute camera coordinates.
export function crowdMotion() {
  let lastTime,
    lastMeter,
    history = new Map();
  return (time, meter) => {
    const dt = time - lastTime;
    if (!(dt >= 0 && dt < 0.35 && meter >= lastMeter && meter - lastMeter < 3))
      history.clear();
    lastTime = time;
    lastMeter = meter;
    const next = new Map(),
      frame = contactFrame(history, next, dt);
    history = next;
    return frame;
  };
}
export function contactFrame(history = new Map(), next = new Map(), dt = 0) {
  const agents = [];
  function add([x, z, yaw], size, standing = false, pose, id, arms = []) {
    const parts = [
      [0, 0, standing ? 0.295 : 0.36, 0.28, 1.55],
      [-0.205, 0, 0.138, 1.18, 1.49],
      [0.205, 0, 0.138, 1.18, 1.49],
    ];
    // Only the first three volumes are static. Keep dynamic joints contiguous.
    const [hx, hy, hz] = pose ? pose("head") : [0, 1.61, 0];
    parts.push([hx, hz, 0.124, hy - 0.14, hy + 0.14]);
    for (const side of [-1, 1]) {
      if (pose) {
        const prefix = side < 0 ? "l" : "r";
        for (const [joint, r] of [
          ["wrist", 0.082],
          ["fingers", 0.062],
          ["femur", 0.098],
          ["humerus", 0.082],
          ["tibia", 0.105],
          ["toes", 0.095],
        ]) {
          const [u, y, v] = pose(prefix + joint);
          parts.push([u, v, r, y - r, y + r]);
        }
        for (const [a, b, r] of [
          ["humerus", "wrist", 0.079],
          ["tibia", "toes", 0.098],
          ["femur", "tibia", 0.084],
        ]) {
          const start = pose(prefix + a),
            end = pose(prefix + b);
          for (const f of [0.333, 0.667]) {
            const [u, y, v] = start.map((n, i) => n + (end[i] - n) * f);
            parts.push([u, v, r, y - r, y + r]);
          }
        }
      }
    }
    parts.push(...arms);
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const agent = {
      x,
      z,
      yaw,
      size,
      id,
      originX: x,
      originZ: z,
      weight: standing ? 0.14 : 1,
      near: [],
      parts: parts.map(([u, v, r, lo, hi]) => [
        (u * c - v * s) * size,
        (u * s + v * c) * size,
        r * size,
        lo * size,
        hi * size,
      ]),
    };
    const previous = history.get(id);
    if (previous) {
      if (dt > 0) agent.from = previous;
      const decay = Math.exp(-7 * dt);
      agent.x += decay * previous.dx;
      agent.z += decay * previous.dz;
    }
    agent.reach = Math.max(
      ...agent.parts.map(([u, v, r]) => Math.hypot(u, v) + r),
    );
    agents.push(agent);
    return agent;
  }
  function solve() {
    // Evaluate relative centre motion, so movement of the camera cancels.
    // Stop at the first torso impact and retain the tangential slide.
    const moving = agents.filter((a) => a.from);
    for (let i = 0; i < moving.length; i++) {
      const a = moving[i];
      for (let j = 0; j < i; j++) {
        const b = moving[j],
          x = a.from.x - b.from.x,
          z = a.from.z - b.from.z;
        if (Math.abs(x) > 3.4 || Math.abs(z) > 3.4) continue;
        const dx = a.x - b.x - x,
          dz = a.z - b.z - z;
        const speed2 = dx * dx + dz * dz;
        if (speed2 > 6.25) continue;
        if (
          a.parts.length === a.from.parts.length &&
          b.parts.length === b.from.parts.length &&
          Math.hypot(x, z) <=
            Math.max(a.from.reach, a.reach) +
              Math.max(b.from.reach, b.reach) +
              Math.sqrt(speed2) +
              0.05
        ) {
          sweepLimbs(a, b, x, z, dx, dz);
        }
        if (speed2 < 0.0001) continue; // skip recycled actors
        const approach = -(dx * x + dz * z);
        if (approach <= 0) continue;
        const r = a.parts[0][2] + b.parts[0][2];
        const discriminant = approach ** 2 - speed2 * (x * x + z * z - r * r);
        if (discriminant <= 0) continue;
        const hit = Math.max(0, (approach - Math.sqrt(discriminant)) / speed2);
        if (hit >= 1) continue;
        const nx = x + hit * dx,
          nz = z + hit * dz;
        const scale =
          (Math.max(0, -(nx * dx + nz * dz)) * (1 - hit)) /
          (Math.max(1e-9, nx * nx + nz * nz) * (a.weight + b.weight));
        a.x += nx * scale * a.weight;
        a.z += nz * scale * a.weight;
        b.x -= nx * scale * b.weight;
        b.z -= nz * scale * b.weight;
      }
    }
    const sorted = agents.slice();
    const range = Math.max(1.2, ...agents.map((a) => 2 * a.reach));
    function visit(done) {
      sorted.sort((a, b) => a.x - b.x);
      let worst = 0;
      for (let i = 0; i < sorted.length; i++) {
        const a = sorted[i];
        for (let j = i + 1; j < sorted.length; j++) {
          const b = sorted[j];
          if (b.x - a.x > range) break;
          const l2 = (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
          if (done) {
            if (l2 <= 1.2 ** 2) {
              a.near.push(b);
              b.near.push(a);
            }
            continue;
          }
          if (l2 > (a.reach + b.reach) ** 2) continue;
          for (const p of a.parts)
            for (const q of b.parts) {
              if (p[4] < q[3] || p[3] > q[4]) continue;
              let dx = a.x + p[0] - b.x - q[0],
                dz = a.z + p[1] - b.z - q[1];
              const radius = p[2] + q[2],
                d2 = dx * dx + dz * dz;
              if (d2 >= radius * radius - 1e-9) continue;
              const dist = Math.sqrt(d2);
              if (dist < 1e-7) {
                const angle = (i * 113 + j * 19) * 2.399963;
                dx = Math.cos(angle);
                dz = Math.sin(angle);
              } else {
                dx /= dist;
                dz /= dist;
              }
              // When a wrist has already crossed the other arm, the nearest
              // exit can push the two torsos together and trap the solver.
              // In that case resolve along the pair's centre separation.
              const cx = a.x - b.x,
                cz = a.z - b.z;
              let correction = radius - dist;
              if (cx * dx + cz * dz < 0 && cx * cx + cz * cz > 1e-8) {
                const length = Math.hypot(cx, cz);
                dx = cx / length;
                dz = cz / length;
                const along = (cx + p[0] - q[0]) * dx + (cz + p[1] - q[1]) * dz;
                correction =
                  Math.sqrt(Math.max(0, radius * radius - d2 + along * along)) -
                  along;
              }
              worst = Math.max(worst, radius - dist);
              const step = (correction + 0.00008) / (a.weight + b.weight);
              a.x += dx * step * a.weight;
              a.z += dz * step * a.weight;
              b.x -= dx * step * b.weight;
              b.z -= dz * step * b.weight;
            }
        }
      }
      return worst;
    }
    for (let pass = 0; pass < 80; pass++) if (visit(false) < 0.0001) break;
    visit(true);
    for (const a of agents)
      if (a.id !== undefined)
        next.set(a.id, {
          x: a.x,
          z: a.z,
          dx: a.x - a.originX,
          dz: a.z - a.originZ,
          parts: a.parts,
          reach: a.reach,
        });
  }
  function dress() {
    for (const a of agents) a.dress?.();
  }
  return { add, solve, dress };
}

// Find closest approach at the SAME instant on both paths. Comparing the
// union of both swept paths pushes apart runners moving in parallel.
function sweepLimbs(a, b, x, z, dx, dz) {
  let correction = 0;
  for (let i = 0; i < a.parts.length; i++) {
    const p = a.parts[i],
      u = a.from.parts[i];
    for (let j = i < 3 ? 3 : 0; j < b.parts.length; j++) {
      const q = b.parts[j],
        v = b.from.parts[j];
      if (
        Math.max(p[4], u[4]) < Math.min(q[3], v[3]) ||
        Math.max(q[4], v[4]) < Math.min(p[3], u[3])
      )
        continue;
      const sx = x + u[0] - v[0],
        sz = z + u[1] - v[1],
        vx = dx + p[0] - u[0] - q[0] + v[0],
        vz = dz + p[1] - u[1] - q[1] + v[1],
        vv = vx * vx + vz * vz;

      // Clip time to simultaneous vertical overlap before minimizing lateral distance.
      const bottom0 = u[4] - v[3],
        bottom1 = p[4] - q[3],
        top0 = v[4] - u[3],
        top1 = q[4] - p[3];
      if ((bottom0 < 0 && bottom1 < 0) || (top0 < 0 && top1 < 0)) continue;
      let lo = 0,
        hi = 1;
      if (bottom0 < 0) lo = bottom0 / (bottom0 - bottom1);
      else if (bottom1 < 0) hi = bottom0 / (bottom0 - bottom1);
      if (top0 < 0) lo = Math.max(lo, top0 / (top0 - top1));
      else if (top1 < 0) hi = Math.min(hi, top0 / (top0 - top1));
      if (lo > hi) continue;
      const t =
        vv < 1e-12
          ? (lo + hi) * 0.5
          : Math.max(lo, Math.min(hi, -(sx * vx + sz * vz) / vv));
      if (t <= 0 || t >= 1) continue;
      const gap = Math.hypot(sx + t * vx, sz + t * vz);
      correction = Math.max(correction, p[2] + q[2] - gap);
    }
  }
  const length = Math.hypot(x, z);
  if (correction <= 0 || length < 1e-6) return;
  const f = correction / (length * (a.weight + b.weight));
  a.x += x * f * a.weight;
  a.z += z * f * a.weight;
  b.x -= x * f * b.weight;
  b.z -= z * f * b.weight;
}
