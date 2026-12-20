import { bodyShape } from "./body-shape.mjs";
import { bindPaper } from "./bib.mjs";
import { PlaneGeometry, Quaternion, Vector3 } from "three";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const require = createRequire(import.meta.url),
  data = require("./body14.json"),
  clip = require("./run13.json");
const sheet = new PlaneGeometry(0.236, 0.152, 12, 3),
  paper = sheet.clone(),
  pos = paper.attributes.position;
const fit = bindPaper(
  sheet.attributes.position,
  bodyShape(data).positions,
  data,
);
const shift = new Float32Array(data.positions.length);
const bones = data.rest.map((p) => ({
  position: new Vector3(...p),
  quaternion: new Quaternion(),
}));
fit(bones, shift, 0, paper, 0);
for (let k = 0; k < pos.count; k++) {
  assert(
    Math.abs(pos.getX(k) - sheet.attributes.position.getX(k) * 0.9) < 1e-5,
  );
  assert(pos.getZ(k) > -0.03);
}
const rest = pos.array.slice();
for (let k = 2; k < shift.length; k += 3) shift[k] = -0.01;
fit(bones, shift, 0, paper, 0);
for (let k = 2; k < rest.length; k += 3)
  assert(Math.abs(pos.array[k] - rest[k] - 0.01) < 1e-6);
console.log(pos.count, "bib anchors track outer garment");

import { buildSync } from "esbuild";
buildSync({
  stdin: {
    contents: require("fs")
      .readFileSync("athletes.js", "utf8")
      .replace("const fabric = knit();", "const fabric = {};"),
    resolveDir: process.cwd(),
  },
  outfile: "work/bones22.cjs",
  platform: "node",
  external: ["three"],
  bundle: true,
});
const { runningBones, athletes } = require("./work/bones22.cjs");
const pool = athletes(new (require("three").Scene)(), 1);
for (const [i, row] of clip.samples.entries()) {
  const pose = (name) => {
    const j = clip.names.indexOf(name) * 3;
    return row.slice(j, j + 3).map((x) => x / 10000);
  };
  const contact = {
    near: [],
    paper: {
      surface: sheet.attributes.position,
      geometry: paper,
      phase: i * 0.15,
    },
  };
  pool.reset();
  pool.draw(
    3,
    0,
    0,
    Math.PI,
    1,
    0xffbb22,
    0x123456,
    0xffffff,
    runningBones(pose),
    i / 60,
    false,
    contact,
  );
  contact.dress();
  for (let k = 0; k < pos.count; k++) {
    assert(Number.isFinite(pos.getZ(k)));
    if (k % 13) assert(pos.getX(k) > pos.getX(k - 1));
    if (k >= 13) assert(pos.getY(k) < pos.getY(k - 13));
  }
}
console.log(
  clip.samples.length,
  "running frames without reversed rows or columns",
);
