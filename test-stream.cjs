const assert = require("node:assert/strict");
const fs = require("node:fs");
const T = require("three");
const models = require("./lod2.json");
const pending = [];
class Loader {
  load(url, success, _, failure) {
    pending.push({ url, success, failure });
  }
}
const src = fs
  .readFileSync("atlas.js", "utf8")
  .replace("__DISTANT_ATLAS__", "{}");
const code = require("esbuild").transformSync(src, { format: "cjs" }).code;
const mod = { exports: {} };
const stub = () => {};
const mocks = {
  three: { ...T, TextureLoader: Loader },
  "./atlas-assets": models.map((_, i) => String(i)),
  "./lod2.json": models,
  "./resolve-photo": { resolvePhoto: stub },
  "./nikkei": { nikkei: stub },
  "./katamachi": { streetWall: stub, westWall: stub },
  "./roofs": { roofLayer: () => ({ update: stub }) },
};
new Function("module", "require", "requestAnimationFrame", code)(
  mod,
  (id) => mocks[id],
  () => 1,
);
const group = new T.Group();
const update = mod.exports.atlas(group, stub);
const ordered = (x, y) =>
  models
    .map(({ center: [a, b] }, i) => ({ i, d: Math.hypot(a - x, b - y) }))
    .filter((o) => o.d < 410)
    .sort((a, b) => a.d - b.d)
    .map((o) => String(o.i));
(async () => {
  const start = ordered(0, 0);
  assert(start.length > 6);
  update(0, 0);
  assert.deepEqual(
    pending.map((r) => r.url),
    start.slice(0, 5),
  );
  const inspected = Number(start.at(-1));
  update.inspect(inspected, { render: stub }, 1, 0);
  update(0, 0);
  assert.equal(pending.length, 6);
  assert.equal(+pending.at(-1).url, inspected);
  const destination = models.find(
    ({ center: [x, y] }) => Math.hypot(x, y) > 1050,
  ).center;
  update(...destination);
  const stale = pending.splice(0);
  let disposed = 0;
  for (const job of stale)
    job.success({
      dispose() {
        disposed++;
      },
    });
  await Promise.resolve();
  assert.equal(disposed, 6);
  const target = ordered(...destination);
  assert.deepEqual(
    pending.map((r) => r.url),
    target.slice(0, 5),
  );
  const first = pending.shift();
  first.failure();
  await Promise.resolve();
  assert.deepEqual(
    pending.map((r) => r.url),
    target.slice(1, 6),
  );
  console.log(
    "Nearest five, inspection priority, seek eviction and error recovery passed",
  );
})();
