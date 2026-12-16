import fs from "node:fs";
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
const z = 15,
  n = 2 ** z,
  tiles = new Set(),
  out = [];
for (const [, lat, lon] of JSON.parse(fs.readFileSync("route.json"))) {
  for (const dx of [-0.0016, 0.0016])
    for (const dy of [-0.0015, 0.0015]) {
      const x = Math.floor(((lon + dx + 180) * n) / 360),
        y = Math.floor(
          ((1 - Math.asinh(Math.tan(((lat + dy) * Math.PI) / 180)) / Math.PI) *
            n) /
            2,
        );
      tiles.add(x + "/" + y);
    }
}
for (const key of tiles) {
  const file = "work/" + key.replace("/", "-") + ".pbf";
  if (!fs.existsSync(file)) {
    const res = await fetch(
      "https://maps.gsi.go.jp/xyz/experimental_bvmap/" + z + "/" + key + ".pbf",
    );
    if (!res.ok) throw Error(res.status);
    fs.writeFileSync(file, new Uint8Array(await res.arrayBuffer()));
  }
  const [x, y] = key.split("/").map(Number);
  const layers = new VectorTile(new PbfReader(fs.readFileSync(file))).layers;
  for (const name of ["waterarea", "label"]) {
    const layer = layers[name];
    for (let i = 0; i < (layer?.length || 0); i++) {
      const f = layer.feature(i);
      if (name === "waterarea" || f.properties.knj?.endsWith("橋"))
        out.push(f.toGeoJSON(x, y, z));
    }
  }
}
console.log(tiles.size, out.length);
fs.writeFileSync("work/water.geojson", JSON.stringify(out));
