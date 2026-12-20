import { brickView } from "./brick";
import { markerView } from "./markers";
import roofs from "./roofs.json";
import katamachi from "./near6.jpg";
import aioi from "./near3.jpg";
import noda from "./near4.jpg";
import fujita from "./near5.jpg";
import brick from "./near2.jpg";
import nearby from "./nearby.json";
import railway from "./near0.jpg";
import nakano from "./near1.jpg";
import * as T from "three";
import city from "./city.json";
import records from "./photos.json";
import images from "./photo-assets";
import mainHall from "./main-hall.jpg";
import places from "./places.json";
export const junctions = places[1];
export const views = new Map();
const crops = JSON.parse("__PHOTO_CROPS__");
const loader = new T.TextureLoader(new T.LoadingManager());
const source = (r) =>
  r.license === "CC0"
    ? "https://creativecommons.org/publicdomain/zero/1.0/"
    : "https://creativecommons.org/licenses/by-sa/" +
      r.license.split(" ").at(-1) +
      "/";
function preview(src) {
  if (src.startsWith("data:")) return src;
  const full = src.replace(/\.jpg$/, ".webp");
  return window.matchMedia("(max-width: 760px)").matches
    ? full.replace("images/", "images/mobile-")
    : full;
}
const hall = {
  at: 0,
  id: "hall",
  name: "大阪府庁舎",
  author: "KishujiRapid",
  url: "https://commons.wikimedia.org/wiki/File:Osaka_Prefectural_Government_Main_Building_view_from_Osaka_Castle.jpg",
  license: "CC BY 4.0",
};
const entries = [
  hall,
  ...records,
  ...nearby.map((r, i) => ({
    ...r,
    photo: [railway, nakano, brick, aioi, noda, fujita, katamachi][i],
  })),
];
export function survey(group, refresh, point, bearing) {
  const surfaces = [];
  for (const r of entries)
    if (r.at === 1994) brickView(r, r.photo, preview, refresh, views);
    else if (r.plate) markerView(r, r.photo, preview, refresh, views);
  for (const r of [
    ...records,
    ...entries.filter((e) => e.uid && e.edges && e.photo),
  ]) {
    const mat = new T.MeshLambertMaterial({
      color: 0xb1b4b4,
      side: T.DoubleSide,
    });
    surfaces.push({ at: r.at, src: r.photo || images[r.id], mat });
    const display = new T.Scene();
    const fill = new T.HemisphereLight(0xfffaff, 0xd9d5cd, 2.15),
      key = new T.DirectionalLight(0xffeed5, 1.38);
    display.add(fill, key);
    let sx = 0,
      sy = 0,
      cx = 0,
      cy = 0,
      total = 0,
      h = 0;
    const bounds = new T.Box3();
    // A single street photograph can contain multiple neighboring frontages.
    // Their meshes share a material, decoded texture and inspection camera.
    for (const facade of [r, ...(r.adjacent || [])]) {
      const [, height, p, tri] =
        facade.uid && r.photo
          ? city[roofs.find((b) => b.uid === facade.uid).index]
          : city.find((row) => row[0] === r.name);
      const roofHeight = height / 10;
      h = Math.max(h, roofHeight);
      const positions = [],
        faces = [];
      for (let i = 0; i < p.length; i += 2)
        positions.push(
          p[i] / 10,
          roofHeight,
          -p[i + 1] / 10,
          p[i] / 10,
          0,
          -p[i + 1] / 10,
        );
      for (let i = 0; i < p.length; i += 2) {
        let j = (i + 2) % p.length;
        faces.push(i, i + 1, j, j, i + 1, j + 1);
      }
      faces.push(...tri.map((i) => i * 2));
      const shell = new T.BufferGeometry();
      shell.setAttribute(
        "position",
        new T.Float32BufferAttribute(positions, 3),
      );
      shell.setIndex(faces);
      shell.computeVertexNormals();
      display.add(
        new T.Mesh(
          shell,
          new T.MeshLambertMaterial({
            color: 0xb4bfc6,
            side: T.DoubleSide,
            flatShading: true,
          }),
        ),
      );
      for (const [edge, quad] of facade.edges) {
        const j = edge * 2,
          k = (j + 2) % p.length;
        const x = p[j] / 10,
          y = p[j + 1] / 10,
          X = p[k] / 10,
          Y = p[k + 1] / 10;
        const len = Math.hypot(X - x, Y - y),
          nx = (y - Y) / len,
          ny = (X - x) / len;
        cx += ((x + X) * len) / 2;
        cy += ((y + Y) * len) / 2;
        total += len;
        // Subdivide the real footprint edge to compensate for perspective in the photograph.
        const geo = new T.PlaneGeometry(1, 1, 32, 24),
          pos = geo.attributes.position,
          uv = geo.attributes.uv;
        const [a, b, c, d, e, f, g, i] = quad;
        const ratio = Math.hypot(a - g, b - i) / Math.hypot(c - e, d - f);
        for (let n = 0; n < pos.count; n++) {
          const t = uv.getX(n),
            v = uv.getY(n),
            s = ((1 - t) * ratio) / (t + (1 - t) * ratio);
          pos.setXYZ(
            n,
            x + (X - x) * t + nx * 0.19,
            T.MathUtils.lerp(facade.bottom ?? 0, facade.top ?? roofHeight, v),
            -y - (Y - y) * t - ny * 0.19,
          );
          uv.setXY(
            n,
            ((g + (a - g) * v) * (1 - s) + (e + (c - e) * v) * s) / r.size[0],
            1 -
              ((i + (b - i) * v) * (1 - s) + (f + (d - f) * v) * s) / r.size[1],
          );
        }
        geo.computeVertexNormals();
        const panel = new T.Mesh(geo, mat);
        panel.receiveShadow = true;
        group.add(panel);
        display.add(panel.clone());
        bounds.union(
          geo.boundingBox || new T.Box3().setFromObject(panel.clone()),
        );
        sx += nx * len;
        sy += ny * len;
      }
    }
    const [px, py] = point(r.at),
      dx = cx / total - px,
      dy = cy / total - py;
    const center = bounds.getCenter(new T.Vector3()),
      dim = bounds.getSize(new T.Vector3());
    const normal = new T.Vector3(sx, 0, -sy).normalize();
    if (r.id === 3) normal.set(-1, 0, -0.2).normalize();
    if (r.id === 1) normal.set(1, 0, 0.22).normalize();
    if (r.id === 2) normal.set(-1, 0, 0.29).normalize();
    if (r.id === 7) normal.set(-1, 0, 0.26).normalize();
    const reach = Math.hypot(dim.x, dim.z);
    const render = (renderer, camera) => {
      const small = camera.aspect < 1;
      const d = Math.max(
        h * (small ? 2.2 : 2.36),
        (reach * (small ? 1.25 : 2.12)) / camera.aspect,
        reach * 1.18,
      );
      camera.position.copy(center).addScaledVector(normal, d);
      camera.position.y += d * 0.085;
      camera.fov = 54;
      camera.updateProjectionMatrix();
      camera.lookAt(center);
      camera.translateY((small ? 0.015 : -0.115) * d);
      if (!small) camera.translateX(0.053 * d);
      display.background = new T.Color(0x253c50);
      key.position.copy(normal);
      key.position.y = 0.8;
      renderer.render(display, camera);
    };
    views.set(r.at, { render, yaw: bearing(r.at) - Math.atan2(dx, dy) });
  }
  const signs = Array.from({ length: 8 }, () => {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(4.2, 0.98),
      new T.MeshBasicMaterial({ side: T.DoubleSide }),
    );
    group.add(mesh);
    return mesh;
  });
  let lastCell = -1;
  return (m) => {
    const cell = Math.floor(m / 25);
    if (cell === lastCell) return;
    lastCell = cell;
    for (const surface of surfaces) updateSurface(surface, m, refresh);
    let count = 0;
    for (const [at, name] of junctions) {
      if (at < m - 45 || at > m + 170 || count === signs.length) continue;
      const obj = signs[count++],
        a = bearing(at - 10),
        [x, y] = point(at - 5);
      obj.visible = true;
      obj.position.set(x - 3.2 * Math.cos(a), 5.18, -y - 3.2 * Math.sin(a));
      obj.rotation.y = -a;
      if (obj.name === name) continue;
      obj.name = name;
      const label = document.createElement("canvas");
      label.width = 512;
      label.height = 120;
      const ctx = label.getContext("2d");
      ctx.fillStyle = "#f4f7f6";
      ctx.fillRect(0, 0, 512, 120);
      ctx.strokeStyle = "#165585";
      ctx.lineWidth = 8;
      ctx.strokeRect(5, 5, 502, 110);
      ctx.textAlign = "center";
      ctx.font = "bold 70px sans-serif";
      ctx.fillStyle = "#124977";
      ctx.fillText(name, 256, 87, 470);
      obj.material.map?.dispose();
      obj.material.map = new T.CanvasTexture(label);
      obj.material.map.colorSpace = T.SRGBColorSpace;
      obj.material.needsUpdate = true;
    }
    for (; count < signs.length; count++) signs[count].visible = false;
  };
}
export function registerPhotos(select, lo, hi, show) {
  const dialog = document.getElementById("compare"),
    refs = document.getElementById("credits");
  for (const r of entries) {
    const link = r.license.startsWith("CC BY ")
      ? "https://creativecommons.org/licenses/by/" +
        r.license.split(" ").at(-1) +
        "/"
      : source(r);
    const credit =
      '<a href="' +
      r.url +
      '" target="_blank" rel="noopener">' +
      r.name +
      "</a> · " +
      r.author +
      ' · <a href="' +
      link +
      '" target="_blank" rel="noopener">' +
      r.license +
      "</a>";
    refs.insertAdjacentHTML("beforeend", "<p>" + credit + "</p>");
    if (r.at < lo || r.at >= hi) continue;
    if (r !== hall) select.add(new Option("相片 · " + r.name, r.at));
    const button = document.createElement("button");
    button.textContent = (r.at / 1000).toFixed(3) + " km　" + r.name;
    const src = r.photo || (r === hall ? mainHall : images[r.id]);
    let warmed = false;
    const warm = () => {
      if (warmed || src.startsWith("data:") || navigator.connection?.saveData)
        return;
      warmed = true;
      const img = new Image();
      img.decoding = "async";
      img.src = preview(src);
    };
    button.addEventListener("pointerenter", warm);
    button.addEventListener("focus", warm);
    button.onclick = () => {
      dialog.close();
      show(r.at);
      const photo = document.getElementById("original");
      photo.onerror = () => {
        photo.onerror = null;
        photo.src = src;
      };
      photo.src = preview(src);
      const full = document.getElementById("fullPhoto");
      full.hidden = src === preview(src);
      full.href = src;
      document.getElementById("caption").innerHTML =
        credit +
        (r.note
          ? "<br>" + r.note
          : r.uid && r.photo
            ? "<br>兩棟上層立面依 2014 年街景、門牌與相鄰位置推定，灰色區域尚待核對"
            : r.photo
              ? "<br>拍攝點距賽道約 " +
                r.dist +
                (r.at === 1994
                  ? " 公尺，山牆與解說牌取自照片，尺寸、圍欄及遮擋處依影像推估"
                  : r.plate
                    ? " 公尺，碑體尺寸依照片估算"
                    : " 公尺，僅供街區對照")
              : r === hall
                ? ""
                : "<br>灰色區域為未貼圖立面");
      document.getElementById("reference").hidden = false;
    };
    document.getElementById("photoList").append(button);
  }
  if (!document.getElementById("photoList").children.length)
    document.getElementById("photoList").textContent =
      "這個賽段還沒有建築照片。可透過賽事紀錄開啟所在地的街景。";
  document.getElementById("photos").onclick = () => dialog.showModal();
  document.getElementById("hideRef").onclick = () => {
    document.getElementById("reference").hidden = true;
    document.getElementById("seek").dispatchEvent(new Event("input"));
  };
}

// Keep a wider eviction range so short seeks don't churn textures.
function updateSurface(surface, m, refresh) {
  const { at, src, mat } = surface;
  const d = Math.abs(m - at);
  if (d > 650) {
    surface.pending = null;
    if (mat.map) {
      mat.map.dispose();
      mat.map = null;
      mat.color.set(0xb1b4b4);
      mat.needsUpdate = true;
    }
    return;
  }
  if (d > 280 || mat.map || surface.pending) return;
  const token = {};
  surface.pending = token;
  function load(url) {
    loader.load(
      url,
      (texture) => {
        if (surface.pending !== token) {
          texture.dispose();
          return;
        }
        surface.pending = null;
        if (crop && url === crop.url) {
          const { x, y, w, h } = crop;
          texture.repeat.set(1 / w, 1 / h);
          texture.offset.set(-x / w, (y + h - 1) / h);
        }
        texture.colorSpace = T.SRGBColorSpace;
        texture.anisotropy = 16;
        mat.color.set(0xffffff);
        mat.map = texture;
        mat.needsUpdate = true;
        requestAnimationFrame(refresh);
      },
      undefined,
      () => {
        if (surface.pending !== token) return;
        if (url !== src) load(src);
        else surface.pending = null;
      },
    );
  }
  const view = preview(src);
  const crop = view.startsWith("data:")
    ? null
    : crops[view.startsWith("./") ? view.slice(2) : view];
  load(crop?.url ?? view);
}
