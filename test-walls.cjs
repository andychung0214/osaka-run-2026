const assert = require("node:assert/strict");
const fs = require("node:fs");
const roofs = require("./roofs.json");
require("esbuild").buildSync({
  entryPoints: ["wall-preview.js"],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: "work/wall-test.cjs",
});
const { frontages } = require("./work/wall-test.cjs");
const pending = new Set(
  fs
    .readFileSync("docs/facades-0-2km.csv", "utf8")
    .trim()
    .split("\n")
    .slice(1)
    .map((row) => row.split(",")[1]),
);
assert.equal(pending.size, 201);
let count = 0;
for (const roof of roofs) {
  const walls = frontages(roof);
  assert(walls.length && walls[0].score > 0, roof.uid);
  if (roof.at < 2000) assert(pending.delete(roof.uid));
  for (const w of walls) {
    assert(w.width > 0 && w.height > 0 && Number.isFinite(w.angle));
    assert(Math.abs(w.normal.x - Math.sin(w.angle)) < 1e-6);
    assert(Math.abs(w.normal.y + Math.cos(w.angle)) < 1e-6);
    assert(w.score <= walls[0].score);
    count++;
  }
}
assert.equal(pending.size, 0);
console.log(roofs.length, "buildings", count, "facades checked");

for (const record of require("./nearby.json").filter((r) => r.edges)) {
  for (const part of [record, ...(record.adjacent ?? [])]) {
    const roof = roofs.find((r) => r.uid === part.uid);
    assert(roof.at < 2000);
    const [, h, p] = require("./city.json")[roof.index];
    assert(part.bottom > 0 && part.top <= h / 10);
    for (const [edge, quad] of part.edges) {
      assert(edge >= 0 && edge < p.length / 2);
      assert(
        quad.length === 8 &&
          quad.every((v, i) => v >= 0 && v <= record.size[i % 2]),
      );
    }
  }
}
console.log("neighboring facade crops and heights validated");
