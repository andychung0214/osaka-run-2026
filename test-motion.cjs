const assert = require("node:assert/strict");
for (const clip of [require("./run13.json"), require("./wave13.json")]) {
  const { samples, names, parents } = clip;
  assert.equal(names.length, 31);
  assert.equal(Object.keys(parents).length, 30);
  for (const [bone, parent] of Object.entries(parents)) {
    const j = names.indexOf(bone) * 3,
      k = names.indexOf(parent) * 3;
    assert(j >= 0 && k >= 0);
    const lengths = samples.map(
      (s) => Math.hypot(...[0, 1, 2].map((d) => s[j + d] - s[k + d])) / 10000,
    );
    assert(Math.max(...lengths) - Math.min(...lengths) < 0.008, bone);
  }
  for (const row of samples)
    assert(row.length === 93 && row.every(Number.isFinite));
  const wrist = names.indexOf("rwrist") * 3 + 1,
    heights = samples.map((s) => s[wrist]);
  assert(Math.max(...heights) - Math.min(...heights) > 1800);
}
console.log("CMU skeleton, bone lengths and wrist motion passed");
