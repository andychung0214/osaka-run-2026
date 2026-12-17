// CMU Graphics Lab, ASF/AMC with XYZ axes. Convert to metres and remove course travel.
const T = require("three"),
  fs = require("fs");
const id = process.argv[2] || "09_01",
  read = (ext) =>
    fs.readFileSync(
      "work/" + (ext === "asf" ? id.split("_")[0] : id) + "." + ext,
      "utf8",
    );
const [defs, tree] = read("asf").split(":hierarchy"),
  bones = {};
function rot(a) {
  return new T.Quaternion().setFromEuler(
    new T.Euler(...a.slice(0, 3).map((n) => (n * Math.PI) / 180), "ZYX"),
  );
}
for (const block of defs.split(":bonedata")[1].split("begin").slice(1)) {
  const data = Object.fromEntries(
    block
      .trim()
      .split(/\r?\n/)
      .map((l) => {
        const [key, ...args] = l.trim().split(/\s+/);
        return [key, args];
      }),
  );
  bones[data.name[0]] = {
    v: new T.Vector3(...data.direction.map(Number)).multiplyScalar(
      +data.length[0],
    ),
    axis: rot(data.axis),
    dof: data.dof || [],
  };
}
const parents = {};
for (const l of tree.trim().split(/\r?\n/).slice(1, -1)) {
  const [p, ...kids] = l.trim().split(/\s+/);
  for (const k of kids) parents[k] = p;
}
const frames = [];
for (const f of read("amc")
  .split(/^\d+\s*$/m)
  .slice(1)) {
  const channels = Object.fromEntries(
    f
      .trim()
      .split(/\r?\n/)
      .map((l) => {
        const [n, ...vals] = l.split(/\s+/);
        return [n, vals.map(Number)];
      }),
  );
  const q = { root: rot(channels.root.slice(3)) },
    points = { root: new T.Vector3(0, channels.root[1], 0) };
  for (const [k, p] of Object.entries(parents)) {
    const { v, axis, dof } = bones[k],
      r = rot(
        ["rx", "ry", "rz"].map((ax) => channels[k]?.[dof.indexOf(ax)] || 0),
      );
    q[k] = q[p]
      .clone()
      .multiply(axis)
      .multiply(r)
      .multiply(axis.clone().invert());
    points[k] = points[p].clone().add(v.clone().applyQuaternion(q[k]));
  }
  frames.push(
    Object.fromEntries(
      Object.entries(points).map(([n, v]) => [
        n,
        [-v.x, v.y, v.z].map((x) => +(x * 0.0564444).toFixed(4)),
      ]),
    ),
  );
}
fs.writeFileSync("work/" + id + ".json", JSON.stringify(frames));
const run = id === "09_01",
  count = run ? 88 : 236;
const names = Object.keys(frames[0]);
const samples = [];
for (let i = 0; i < count; i += run ? 2 : 4) {
  const f = frames[i],
    a = run
      ? 0
      : Math.atan2(
          f.rclavicle[2] - f.lclavicle[2],
          f.rclavicle[0] - f.lclavicle[0],
        ),
    c = Math.cos(a),
    s = Math.sin(a);
  const row = [];
  for (const n of names) {
    let [x, y, z] = f[n];
    if (run && i < 12) {
      const blend = (1 + Math.cos((Math.PI * i) / 12)) / 2;
      [x, y, z] = f[n].map((v, k) => v + (frames[i + count][n][k] - v) * blend);
    }
    row.push(
      ...[x * c + z * s, y, z * c - x * s].map((v) => Math.round(v * 10000)),
    );
  }
  samples.push(row);
}
fs.writeFileSync(
  run ? "run13.json" : "wave13.json",
  JSON.stringify({ parents, names, samples }),
);
