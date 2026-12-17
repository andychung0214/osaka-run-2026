// MakeHuman base.obj and default_weights.mhw (CC0). Retarget to CMU endpoints.
const fs = require("fs"),
  src = fs.readFileSync("work/base.obj", "utf8"),
  v = [],
  uv = [],
  groups = {};
let group;
for (const line of src.split(/\r?\n/)) {
  const [type, ...args] = line.trim().split(/\s+/);
  if (type === "v") v.push(args.map((n) => Number(n) / 10));
  if (type === "vt") uv.push(args.map(Number));
  if (type === "g") group = groups[args[0]] ??= [];
  if (type === "f") group.push(args);
}
const joint = {};
for (const [name, faces] of Object.entries(groups)) {
  if (!name.startsWith("joint-")) continue;
  const pts = faces.flat().map((k) => v[parseInt(k) - 1]);
  joint[name.slice(6)] = [0, 1, 2].map(
    (i) => pts.reduce((a, p) => a + p[i], 0) / pts.length,
  );
}
console.log(
  Object.entries(joint)
    .filter(([n]) =>
      /^(head|neck|ground|spine|pelvis|l-(shoulder|hand$|elbow|ankle|foot|knee|upper-leg|eye$))/.test(
        n,
      ),
    )
    .map(([n, p]) => [n, p.map((x) => +x.toFixed(3))]),
);
console.log(groups.body.length, groups.body[0], v.length);
const { PNG } = require("./work/bake/node_modules/pngjs");
const tex = PNG.sync.read(fs.readFileSync("work/aksel.png"));
const channels = [
  "pelvis",
  "neck",
  "head",
  "l-shoulder",
  "l-elbow",
  "l-hand",
  "l-upper-leg",
  "l-knee",
  "l-ankle",
  "r-shoulder",
  "r-elbow",
  "r-hand",
  "r-upper-leg",
  "r-knee",
  "r-ankle",
];
const weights = v.map(() => new Map());
for (const [name, pairs] of Object.entries(
  require("./work/weights.json").weights,
)) {
  const side = name.endsWith(".L") ? 3 : 9;
  const bone = /upperarm/.test(name)
    ? side
    : /lowerarm/.test(name)
      ? side + 1
      : /finger|metacarpal|wrist/.test(name)
        ? side + 2
        : /upperleg/.test(name)
          ? side + 3
          : /lowerleg/.test(name)
            ? side + 4
            : /foot|toe/.test(name)
              ? side + 5
              : /neck/.test(name)
                ? 1
                : /root|spine|breast|clavicle|shoulder|pelvis/.test(name)
                  ? 0
                  : 2;
  for (const [i, w] of pairs)
    weights[i].set(bone, (weights[i].get(bone) || 0) + w);
}
const out = {
  positions: [],
  indices: [],
  joints: [],
  weights: [],
  skin: [],
  zone: [],
  rest: channels.map((n) => joint[n]),
  toes: joint["l-foot-2"],
  finger: joint["l-finger-3-1"],
};
const seen = new Map();
function vertex(key, zone) {
  const [vi, ti] = key.split("/").map((n) => Number(n) - 1),
    id = vi + ":" + zone;
  if (seen.has(id)) return seen.get(id);
  const i = seen.size;
  seen.set(id, i);
  const [x, y, z] = v[vi],
    [u, w] = uv[ti],
    index =
      (Math.floor((1 - w) * tex.height) * tex.width +
        Math.floor(u * tex.width)) *
      4;
  const list = [...weights[vi]].sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (!list.length) list.push([0, 1]);
  const total = list.reduce((t, p) => t + p[1], 0);
  while (list.length < 4) list.push([0, 0]);
  out.weights.push(...list.map((p) => Math.round((10000 * p[1]) / total)));
  out.joints.push(...list.map((p) => p[0]));
  out.positions.push(...[x, y, z].map((n) => Math.round(n * 10000)));
  out.zone.push(zone);
  out.skin.push(
    ...(zone === 0 ? [...tex.data.slice(index, index + 3)] : [255, 255, 255]),
  );
  return i;
}
for (const face of groups.body) {
  const [x, y, z] = [0, 1, 2].map(
    (i) => face.reduce((s, k) => s + v[parseInt(k) - 1][i], 0) / face.length,
  );
  const arm = Math.abs(x) > 0.235 && y > 0.09;
  const hair = y > 0.763 + 0.45 * (z - 0.08) || (y > 0.642 && z < 0.038);
  const zone = hair
    ? 4
    : y < -0.662
      ? 5
      : y < -0.572
        ? 3
        : y < -0.15
          ? 0
          : y < 0.091
            ? 2
            : y > 0.567 || (arm && y < 0.464)
              ? 0
              : 1;
  const row = face.map((k) => vertex(k, zone));
  for (let i = 2; i < row.length; i++)
    out.indices.push(row[0], row[i - 1], row[i]);
}
console.log(seen.size, out.finger, out.zone.length, out.skin.length);
fs.writeFileSync("body14.json", JSON.stringify(out));
