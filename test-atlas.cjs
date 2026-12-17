const assert = require("node:assert/strict");
const buildings = require("./lod2.json");
const rows = require("./city.json");
const assets = require("fs")
  .readFileSync("atlas-assets.js", "utf8")
  .match(/atlas\/[^"]+jpg/g);
assert.equal(buildings.length, 99);
assert.equal(buildings.filter((b) => b.at < 2000).length, 75);
for (const key of ["id", "uid", "index"])
  assert.equal(new Set(buildings.map((b) => b[key])).size, buildings.length);
assert.equal(assets.length, buildings.length);
for (const [i, b] of buildings.entries()) {
  assert.ok(
    rows[b.index][1] > 0 &&
      ((b.reviewed && b.match >= 0.63) ||
        b.match >= 0.7 ||
        (b.official && b.match >= 0.55)) &&
      b.match <= 1,
  );
  assert.ok(b.data.some((r) => r.some((p) => p[2] > 2)));
  assert.equal(require("fs").readFileSync(assets[i]).readUInt16BE(0), 0xffd8);
  for (const r of b.data) {
    assert.ok(r.length >= 3);
    for (const p of r)
      assert.ok(
        p.length === 5 &&
          p.every(Number.isFinite) &&
          p.slice(3).every((v) => v >= 0 && v <= 1),
      );
  }
}
console.log("99 textured buildings validated");
const ids = new Set(buildings.flatMap((b) => [b.index, ...b.extra]));
assert.equal(ids.size, 112);
const roofs = require("./roofs.json");
assert.equal(new Set(roofs.map((b) => b.uid)).size, 707);
assert.equal(roofs.filter((b) => b.at < 2000).length, 201);
for (const b of roofs) {
  assert.ok(rows[b.index][3].length && !ids.has(b.index));
}
