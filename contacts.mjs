// Ground-plane projection of standing capsules and shoulder volumes.
// Solve from the current route sample so arbitrary seeks remain reproducible.
export function contactFrame() {
  const agents = [];
  function add([x, z, yaw], size, standing = false) {
    const agent = {
      x,
      z,
      yaw,
      size,
      weight: standing ? 0.14 : 1,
      near: [],
      parts: [
        [0, 0, size * (standing ? 0.295 : 0.36)],
        ...[-1, 1].map((side) => [
          side * 0.205 * size * Math.cos(yaw),
          side * 0.205 * size * Math.sin(yaw),
          0.138 * size,
        ]),
      ],
    };
    agents.push(agent);
    return agent;
  }
  function solve() {
    const pairs = [];
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      for (let j = 0; j < i; j++) {
        const b = agents[j];
        if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 < 2.25) pairs.push([a, b]);
      }
    }
    for (let pass = 0; pass < 7; pass++) {
      let moved = false;
      for (const [a, b] of pairs)
        for (const p of a.parts)
          for (const q of b.parts) {
            let dx = a.x + p[0] - b.x - q[0],
              dz = a.z + p[1] - b.z - q[1];
            const r = p[2] + q[2],
              dist2 = dx * dx + dz * dz;
            if (dist2 >= r * r - 1e-8) continue;
            const dist = Math.sqrt(dist2);
            if (dist < 1e-7) {
              dx = 1;
              dz = 0;
            } else {
              dx /= dist;
              dz /= dist;
            }
            const step = (r - dist) / (a.weight + b.weight);
            a.x += dx * step * a.weight;
            a.z += dz * step * a.weight;
            b.x -= dx * step * b.weight;
            b.z -= dz * step * b.weight;
            moved = true;
          }
      if (!moved) break;
    }
    for (const [a, b] of pairs) {
      if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 1.05 ** 2) continue;
      a.near.push(b);
      b.near.push(a);
    }
  }
  function dress() {
    for (const a of agents) a.dress?.();
  }
  return { add, solve, dress };
}
