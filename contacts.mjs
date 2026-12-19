// Ground-plane capsules with height intervals. Rebuild the broad phase after
// each projection: a compression wave may put previously distant people in contact.
export function contactFrame() {
  const agents = [];
  function add([x, z, yaw], size, standing = false, pose) {
    const parts = [[0, 0, standing ? 0.295 : 0.36, 0.28, 1.55]];
    for (const side of [-1, 1]) {
      parts.push([side * 0.205, 0, 0.138, 1.18, 1.49]);
      if (pose) {
        const prefix = side < 0 ? "l" : "r";
        for (const [joint, r] of [
          ["wrist", 0.082],
          ["humerus", 0.082],
          ["tibia", 0.105],
          ["toes", 0.095],
        ]) {
          const [u, y, v] = pose(prefix + joint);
          parts.push([u, v, r, y - r, y + r]);
        }
      }
    }
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const agent = {
      x,
      z,
      yaw,
      size,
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
    agent.reach = Math.max(
      ...agent.parts.map(([u, v, r]) => Math.hypot(u, v) + r),
    );
    agents.push(agent);
    return agent;
  }
  function solve() {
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
              worst = Math.max(worst, radius - dist);
              const step = (radius - dist + 0.00008) / (a.weight + b.weight);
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
  }
  function dress() {
    for (const a of agents) a.dress?.();
  }
  return { add, solve, dress };
}
