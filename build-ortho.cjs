// PLATEAU Osaka City 2022 R2 GeoTIFFs with companion world files.
// Build native-resolution, north-up texture patches without enlarging pixels.
const fs = require("node:fs"),
  sharp = require("sharp"),
  city = require("./city.json"),
  roofs = require("./roofs.json");
const assert = require("node:assert/strict");
async function build() {
  const tiles = [];
  for (const id of [31, 32, 41, 51, 21, 22]) {
    const file = "work/ortho/523504" + id;
    const [sx, b, c, sy, x, y] = fs
      .readFileSync(file + ".tfw", "utf8")
      .trim()
      .split(/\s+/)
      .map(Number);
    assert(!b && !c && sx > 0 && sy < 0);
    const { data, info } = await sharp(file + ".tif")
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    assert.equal(info.channels, 3);
    tiles.push({ sx, sy, x, y, data, ...info });
  }
  const { sx, sy, x, y } = tiles[0];
  const uv = (a, b) => [
    (135.52055064 + a / 914000 - x) / sx + 0.5,
    (34.68629437 + b / 1112000 - y) / sy + 0.5,
  ];
  const patches = [];
  fs.mkdirSync("ortho", { recursive: true });
  for (let k = 0; k < 8; k++) {
    const rows = roofs.filter((b) => Math.floor(b.at / 500) === k);
    if (!rows.length) continue;
    const pts = rows.flatMap((b) => {
      const a = city[b.index][2];
      return Array.from({ length: a.length / 2 }, (_, i) =>
        uv(a[i * 2], a[i * 2 + 1]),
      );
    });
    const bounds = [0, 1].map((j) => {
      let a = pts.map((p) => p[j]);
      return [Math.floor(Math.min(...a)) - 90, Math.ceil(Math.max(...a)) + 90];
    });
    const [[left, right], [top, bottom]] = bounds,
      width = right - left,
      height = bottom - top;
    const buffer = Buffer.alloc(width * height * 3);
    for (let j = 0; j < height; j++)
      for (let i = 0; i < width; i++) {
        const px = x + (left + i) * sx,
          py = y + (top + j) * sy;
        const tile = tiles.find(
          (t) =>
            px >= t.x - sx / 2 &&
            px < t.x + (t.width - 0.5) * sx &&
            py <= t.y - sy / 2 &&
            py > t.y + (t.height - 0.5) * sy,
        );
        if (!tile) throw Error([k, px, py]);
        const offset =
          (Math.round((py - tile.y) / sy) * tile.width +
            Math.round((px - tile.x) / sx)) *
          3;
        buffer.writeUIntLE(
          tile.data.readUIntLE(offset, 3),
          (j * width + i) * 3,
          3,
        );
      }
    const name = "ortho/roof" + k + ".webp";
    const result = await sharp(buffer, { raw: { width, height, channels: 3 } })
      .webp({ quality: 94, effort: 5 })
      .toFile(name);
    console.log(k, rows.length, width, height, result.size);
    patches.push(
      "{..." +
        JSON.stringify({
          k,
          width,
          height,
          x: (x + (left - 0.5) * sx - 135.52055064) * 91400,
          y: (y + (top - 0.5) * sy - 34.68629437) * 111200,
          dx: sx * 91400,
          dy: sy * 111200,
        }) +
        ',url:require("./' +
        name +
        '")}',
    );
  }
  fs.writeFileSync(
    "ortho-assets.js",
    "export default [\n" + patches.join(",\n") + "\n];\n",
  );
}
build().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
