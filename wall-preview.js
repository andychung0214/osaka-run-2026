import * as T from "three";
import city from "./city.json";
import roofs from "./roofs.json";
export function frontages(row) {
  const [, height, xy] = city[row.index];
  const pts = [];
  for (let i = 0; i < xy.length; i += 2)
    pts.push(new T.Vector2(xy[i] / 10, xy[i + 1] / 10));
  const winding = Math.sign(T.ShapeUtils.area(pts));
  const [lat, lon] = new URL(row.street).searchParams
    .get("viewpoint")
    .split(",")
    .map(Number);
  const camera = new T.Vector2(
    (lon - 135.52055064) * 91400,
    (lat - 34.68629437) * 111200,
  );
  return pts
    .map((a, i) => {
      const b = pts[(i + 1) % pts.length],
        mid = a.clone().lerp(b, 0.5),
        normal = b
          .clone()
          .sub(a)
          .rotateAround(new T.Vector2(), (-winding * Math.PI) / 2)
          .normalize();
      const width = a.distanceTo(b),
        toRoad = camera.clone().sub(mid);
      const score =
        (normal.dot(toRoad.normalize()) * Math.min(width, 12)) /
        Math.max(1, camera.distanceTo(mid));
      return {
        width,
        height: height / 10,
        mid,
        normal,
        score,
        angle: Math.atan2(normal.x, -normal.y),
        bearing:
          Math.round((Math.atan2(normal.x, normal.y) * 180) / Math.PI + 360) %
          360,
      };
    })
    .filter((e) => e.width > 0.3)
    .sort((a, b) => b.score - a.score);
}
// One temporary, local-only projection. No uploads or persistent photo storage.
export function wallPreview(group, refresh) {
  const get = (id) => document.getElementById(id);
  const panel = get("localWall"),
    list = get("roofList"),
    faces = get("wallFace"),
    file = get("wallFile"),
    clear = get("wallClear"),
    label = get("wallState");
  const wall = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  wall.visible = false;
  group.add(wall);
  let generation = 0,
    edges;
  function reset() {
    generation++;
    wall.visible = false;
    wall.material.map?.dispose();
    wall.material.map = null;
    file.value = "";
    clear.disabled = true;
    label.textContent = "";
  }
  function choose() {
    reset();
    if (!list.value) return;
    edges = frontages(roofs[list.value]);
    faces.replaceChildren();
    for (const [i, e] of edges.entries())
      faces.add(
        new Option(
          "牆面 " +
            (i + 1) +
            " · 朝向 " +
            e.bearing +
            "° · 寬 " +
            e.width.toFixed(1) +
            " m",
          i,
        ),
      );
    file.disabled = !edges.length;
  }
  list.addEventListener("change", choose);
  panel.addEventListener("toggle", () => {
    if (panel.open && !edges) choose();
  });
  clear.onclick = () => {
    reset();
    refresh();
  };
  function place() {
    const e = edges[faces.value];
    if (!e || !wall.material.map) return;
    wall.scale.set(e.width, e.height, 1);
    wall.rotation.y = e.angle;
    wall.position.set(
      e.mid.x + 0.15 * e.normal.x,
      e.height / 2,
      -e.mid.y - 0.15 * e.normal.y,
    );
    wall.visible = true;
    get("roofRoad").click();
  }
  faces.onchange = place;
  file.onchange = async () => {
    const image = file.files[0];
    if (!image) return;
    reset();
    const id = generation;
    label.textContent = "讀取照片中…";
    try {
      const img = new Image(),
        url = URL.createObjectURL(image);
      try {
        img.src = url;
        await img.decode();
      } finally {
        URL.revokeObjectURL(url);
      }
      if (id !== generation) return;
      const canvas = document.createElement("canvas"),
        scale = Math.min(1, 4096 / Math.max(img.width, img.height));
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      wall.material.map = map;
      wall.material.needsUpdate = true;
      label.textContent = "預覽中 · " + image.name;
      clear.disabled = false;
      place();
    } catch {
      if (id === generation)
        label.textContent = "無法讀取照片，請選擇 JPG、PNG 或 WebP。";
    }
  };
}
