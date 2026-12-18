// Three coupled rings. Anchor the upper edge near the shoulders.
export function jersey() {
  const offset = new Float32Array(36),
    speed = new Float32Array(36),
    force = new Float32Array(36);
  let time, height, turn;
  function reset() {
    time = undefined;
    offset.fill(0);
    speed.fill(0);
  }
  function step(t, y, angle) {
    if (time === undefined || t < time || t - time > 0.3) reset();
    let dt = time === undefined ? 0 : t - time;
    const kick = dt ? Math.max(-1.2, Math.min(1.2, (y - height) / dt)) : 0;
    const twist = dt ? Math.max(-3, Math.min(3, (angle - turn) / dt)) : 0;
    time = t;
    height = y;
    turn = angle;
    while (dt > 0) {
      const h = Math.min(dt, 1 / 120);
      dt -= h;
      for (let i = 0; i < 36; i++) {
        const sector = i % 12,
          row = i - sector,
          phi = (sector * Math.PI) / 6;
        const q = offset[i],
          below = i >= 12 ? offset[i - 12] : q,
          above = i < 24 ? offset[i + 12] : 0;
        const bend =
          offset[row + ((sector + 11) % 12)] +
          offset[row + ((sector + 1) % 12)] -
          2 * q;
        force[i] =
          91 * bend +
          124 * (below + above - 2 * q) -
          145 * q -
          10 * speed[i] +
          (1 - row / 40) *
            (kick * 2 * Math.cos(phi) +
              twist * 0.42 * Math.sin(2 * phi) +
              0.48 * Math.sin(2 * sector + t * 8));
      }
      for (let i = 0; i < 36; i++) {
        speed[i] += force[i] * h;
        offset[i] = Math.min(0.022, Math.max(-0.006, offset[i] + speed[i] * h));
      }
    }
  }
  return { offset, reset, step };
}
