// Integrate the projected area of nearby triangles in the vertex hemisphere.
// Baked once for the shared MakeHuman rest mesh, not once per actor.
const T = require("three"),
  fs = require("node:fs"),
  data = require("./body14.json");
const P = data.positions.map((n) => n / 10000),
  G = new T.BufferGeometry();
G.setAttribute("position", new T.Float32BufferAttribute(P, 3));
G.setIndex(data.indices);
G.computeVertexNormals();
const points = data.zone.map((_, i) => new T.Vector3().fromArray(P, i * 3));
const cells = new Map(),
  key = (x, y, z) => (x * 64 + y) * 64 + z,
  cell = (p) => p.toArray().map((v) => Math.floor(v / 0.1));
const smooth = new Map();
points.forEach((p, i) => {
  const k = p.toArray().join();
  if (!smooth.has(k)) smooth.set(k, new T.Vector3());
  smooth
    .get(k)
    .add(new T.Vector3().fromBufferAttribute(G.attributes.normal, i));
});
for (let i = 0; i < data.indices.length; i += 3) {
  const [a, b, c] = data.indices.slice(i, i + 3).map((j) => points[j]),
    tri = new T.Triangle(a, b, c),
    area = tri.getArea();
  if (area < 1e-10) continue;
  const center = tri.getMidpoint(new T.Vector3()),
    id = key(...cell(center));
  if (!cells.has(id)) cells.set(id, []);
  cells.get(id).push({ center, area, n: tri.getNormal(new T.Vector3()) });
}
const delta = new T.Vector3();
const ao = points.map((p) => {
  const [x, y, z] = cell(p),
    normal = smooth.get(p.toArray().join()).normalize();
  let value = 0;
  for (let i = x - 1; i <= x + 1; i++)
    for (let j = y - 1; j <= y + 1; j++)
      for (let k = z - 1; k <= z + 1; k++) {
        for (const face of cells.get(key(i, j, k)) || []) {
          delta.subVectors(face.center, p);
          const l = delta.lengthSq();
          if (l > 0.01 || l < 1e-9) continue;
          const angle = normal.dot(delta);
          if (angle <= 0) continue;
          value +=
            (((angle * Math.max(0, -face.n.dot(delta))) / l) *
              (1 - l * 100) *
              face.area) /
            (Math.PI * l + face.area);
        }
      }
  return Math.round(255 * Math.max(0.43, Math.exp(-value * 1.6)));
});
fs.writeFileSync("body-ao.json", JSON.stringify(ao) + "\n");
console.log("AO vertices", ao.length, ao.filter((x) => x < 235).length);
