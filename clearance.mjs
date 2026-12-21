// PLATEAU footprints are in decimetres. Include an apron for street furniture
// and check both the filled polygon and the distance to every segment.
export function clearance(features) {
  const cells = new Map();
  const cell = (n) => Math.floor(n / 200);
  const key = (x, y) => x * 65536 + y;
  for (const [, height, p] of features) {
    if (!height || p.length < 6) continue;
    let l = Infinity,
      r = -Infinity,
      b = Infinity,
      t = -Infinity;
    for (let i = 0; i < p.length; i += 2) {
      l = Math.min(l, p[i]);
      r = Math.max(r, p[i]);
      b = Math.min(b, p[i + 1]);
      t = Math.max(t, p[i + 1]);
    }
    for (let i = cell(l - 10); i <= cell(r + 10); i++)
      for (let j = cell(b - 10); j <= cell(t + 10); j++) {
        const id = key(i, j);
        if (!cells.has(id)) cells.set(id, []);
        cells.get(id).push(p);
      }
  }
  return (east, north, radius) => {
    const x = east * 10,
      y = north * 10;
    const rows = cells.get(key(cell(x), cell(y)));
    if (!rows) return true;
    const r2 = radius * radius * 100;
    for (const p of rows) {
      let inside = false;
      for (let j = p.length - 2, i = 0; i < p.length; j = i, i += 2) {
        const vx = p[i] - p[j],
          vy = p[i + 1] - p[j + 1],
          dx = x - p[j],
          dy = y - p[j + 1];
        if (p[j + 1] > y !== p[i + 1] > y && dx < (vx * dy) / vy)
          inside = !inside;
        const k = Math.min(
          1,
          Math.max(0, (vx * dx + vy * dy) / (vx * vx + vy * vy || 1)),
        );
        if ((dx - k * vx) ** 2 + (dy - k * vy) ** 2 <= r2) return false;
      }
      if (inside) return false;
    }
    return true;
  };
}
