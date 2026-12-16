const assert = require("node:assert/strict");
const buildings = require("./lod2.json");
const rows = require("./city.json");
const assets = require("fs")
  .readFileSync("atlas-assets.js", "utf8")
  .match(/atlas\/[^"]+jpg/g);
assert.equal(buildings.length, 83);
assert.equal(buildings.filter((b) => b.at < 2000).length, 60);
for (const key of ["id", "uid", "index"])
  assert.equal(new Set(buildings.map((b) => b[key])).size, buildings.length);
assert.equal(assets.length, buildings.length);
for (const [i, b] of buildings.entries()) {
  assert.ok(rows[b.index][1] > 0 && b.match >= 0.7 && b.match <= 1);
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
console.log("83 textured buildings validated");
