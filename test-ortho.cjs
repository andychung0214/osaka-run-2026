const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  sharp = require("sharp");
const city = require("./city.json"),
  roofs = require("./roofs.json");
require("esbuild").buildSync({
  entryPoints: ["ortho-assets.js"],
  bundle: true,
  platform: "node",
  format: "cjs",
  loader: { ".webp": "file" },
  outdir: "work/test-ortho",
});
const patches = require("./work/test-ortho/ortho-assets.js").default;
async function verify() {
  assert.equal(patches.length, 7);
  for (const tile of patches) {
    const image = sharp("work/test-ortho/" + tile.url);
    const { width, height } = await image.metadata();
    assert.equal(width, tile.width);
    assert.equal(height, tile.height);
    assert(
      tile.dx > 0.36 && tile.dx < 0.37 && -tile.dy > 0.44 && -tile.dy < 0.45,
    );
    assert((await image.stats()).entropy > 3);
    const output = fs
      .readdirSync("docs/images")
      .find((s) => s.startsWith("roof" + tile.k + "-"));
    assert.deepEqual(
      fs.readFileSync("docs/images/" + output),
      fs.readFileSync("ortho/roof" + tile.k + ".webp"),
    );
  }
  for (const b of roofs) {
    const t = patches.find((t) => t.k === Math.floor(b.at / 500));
    const p = city[b.index][2];
    for (let i = 0; i < p.length; i += 2) {
      const x = (p[i] / 10 - t.x) / t.dx,
        y = (p[i + 1] / 10 - t.y) / t.dy;
      assert(x >= 89 && y >= 89 && x <= t.width - 89 && y <= t.height - 89);
    }
  }
  console.log(
    roofs.length,
    "roof footprints verified in",
    patches.length,
    "orthophoto patches",
  );
}
verify().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
