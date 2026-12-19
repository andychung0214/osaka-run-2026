import anchors from "./anchors.json";
import places from "./places.json";
import * as T from "three";
import photo from "./main-hall.jpg";
import shops from "./shops.json";

// KishujiRapid, CC BY 4.0. The three UV regions follow the stepped east elevation.
export function facade(group, refresh) {
  const image = new T.Texture();
  const loader = new T.ImageLoader();
  const url = photo.startsWith("data:")
    ? photo
    : photo.replace(/\.jpg$/, ".webp");
  const loaded = (bitmap) => {
    image.image = bitmap;
    image.needsUpdate = true;
    requestAnimationFrame(refresh);
  };
  loader.load(url, loaded, undefined, () => {
    if (url !== photo) loader.load(photo, loaded);
  });
  image.colorSpace = T.SRGBColorSpace;
  image.anisotropy = 8;
  const material = new T.MeshLambertMaterial({
    map: image,
    side: T.DoubleSide,
  });
  function panel(x, y, X, Y, u, U) {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [
          x + 0.14,
          0,
          -y,
          X + 0.14,
          0,
          -Y,
          X + 0.14,
          32.03,
          -Y,
          x + 0.14,
          32.03,
          -y,
        ],
        3,
      ),
    );
    geo.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        [u / 1280, 0.329, U / 1280, 0.329, U / 1280, 0.639, u / 1280, 0.639],
        2,
      ),
    );
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    const front = new T.Mesh(geo, material);
    front.receiveShadow = true;
    group.add(front);
  }
  panel(-44.67, 56.3, -40.68, 23.01, 1106, 771);
  panel(-40.68, 23.01, -35.61, 23.62, 771, 722);
  panel(-35.61, 23.62, -31.84, -7.02, 722, 477);
  panel(-31.84, -7.02, -37.35, -7.68, 477, 456);
  panel(-37.35, -7.68, -32.73, -41.78, 456, 151);
}
const menus = [
  ["珈琲 ひより", "#573826"],
  ["串かつ 七福", "#c13627"],
  ["青葉書店", "#175d50"],
  ["うどん つばき", "#273f58"],
  ["お好み焼 ふく", "#b83624"],
  ["茶房 みどり", "#356245"],
  ["らーめん 日和", "#af291b"],
  ["和菓子 千鳥", "#714349"],
  ["喫茶 夕凪", "#2f5161"],
  ["手打ちそば", "#363b43"],
];
function storefront([text, col], i) {
  const c = document.createElement("canvas");
  c.width = 1536;
  c.height = 1024;
  const ctx = c.getContext("2d");
  ctx.scale(2, 2);
  function rect(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  rect(0, 0, 768, 512, "#322e2b");
  for (let j = 0; j < 6; j++) {
    rect(10 + j * 126, 153, 115, 325, "#4d6067");
    rect(10 + j * 126, 185, 115, 183, i % 2 ? "#323937" : "#28343a");
    rect(10 + j * 126, 172, 115, 8, "#ffebb0");
    rect(10 + j * 126, 370, 115, 27, "#a99471");
  }
  rect(0, 0, 768, 138, col);
  rect(12, 9, 744, 3, "#f7deac");
  rect(12, 125, 744, 3, "#f7deac");
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff8e6";
  ctx.font = "bold 84px serif";
  ctx.fillText(text, 384, 98, 707);
  if (i === 28) {
    rect(0, 0, 768, 138, "#173137");
    ctx.fillStyle = "#f6ead6";
    ctx.font = "italic 72px Georgia";
    ctx.fillText("Dans Le Ciel", 384, 92);
  }
  if (text !== "ローソン" && i % 2 && i !== 37)
    for (let j = 0; j < 5; j++) rect(169 + j * 87, 147, 82, 94, col);
  if (text === "ローソン") {
    rect(0, 0, 768, 140, "#0074b2");
    rect(0, 27, 768, 80, "#f3fcff");
    rect(0, 111, 768, 6, "#df3844");
    ctx.fillStyle = "#07649e";
    ctx.font = "bold 72px sans-serif";
    ctx.fillText("LAWSON", 384, 94);
    for (const x of [260, 384]) {
      rect(x, 170, 120, 309, "#789194");
      rect(x + 4, 175, 112, 297, "#364b52");
      rect(x + 8, 195, 104, 65, "#a9b2ac");
      rect(x + 8, 270, 104, 8, "#ebf8ff");
    }
    rect(371, 299, 5, 54, "#bfc8cd");
    rect(392, 299, 5, 54, "#bfc8cd");
    for (let j = 0; j < 6; j++) rect(10 + j * 126, 368, 115, 12, "#008ac7");
  }
  const glass = ctx.createLinearGradient(0, 165, 0, 475);
  glass.addColorStop(0, "#d6edf044");
  glass.addColorStop(0.43, "#cbd7cd14");
  glass.addColorStop(1, "#10152177");
  for (let k = 0; k < 6; k++) {
    const x = 11 + k * 126;
    rect(x, 242, 114, 228, glass);
    rect(x, 244, 2, 223, "#d2e5ef80");
    rect(x, 395, 114, 4, "#e4eeec50");
  }
  rect(0, 139, 768, 11, "#120d0a88");
  rect(0, 480, 768, 7, "#aba698");
  rect(0, 490, 768, 6, "#656360");
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 16;
  return new T.MeshLambertMaterial({ map });
}
export function storefronts(group) {
  // Approximate garage front on the east-facing 17.9 m footprint edge.
  const fire = document.createElement("canvas");
  fire.width = 1536;
  fire.height = 512;
  const g = fire.getContext("2d");
  const paint = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  paint(0, 0, 1536, 512, "#afa79a");
  for (let i = 0; i < 3; i++) {
    const x = 25 + i * 506;
    paint(x, 110, 473, 404, "#34383b");
    paint(x + 8, 124, 456, 386, "#848e92");
    for (let j = 0; j < 33; j++) paint(x + 8, 125 + j * 12, 456, 2, "#667075");
    for (let k = 0; k < 6; k++) paint(x + 18 + k * 74, 261, 65, 47, "#27343e");
    paint(x, 100, 473, 10, "#872921");
    paint(x + 410, 69, 38, 21, "#ee3627");
  }
  g.fillStyle = "#252833";
  g.textAlign = "center";
  g.font = "bold 56px sans-serif";
  g.fillText("大阪市消防局　都島消防署　東野田出張所", 768, 68);
  const map = new T.CanvasTexture(fire);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const garage = new T.Mesh(
    new T.PlaneGeometry(17.6, 5.4),
    new T.MeshLambertMaterial({ map }),
  );
  garage.position.set(553.34, 2.7, -1000.1);
  garage.rotation.y = Math.atan2(17.5, -3.6);
  garage.receiveShadow = true;
  group.add(garage);
  const trim = new T.MeshStandardMaterial({
    color: 0xa9a399,
    metalness: 0.27,
    roughness: 0.48,
  });
  for (const x of [-8.69, -2.9, 2.9, 8.69]) {
    const jamb = new T.Mesh(new T.BoxGeometry(0.2, 4.35, 0.26), trim);
    jamb.position.set(x, -0.51, 0.1);
    jamb.castShadow = jamb.receiveShadow = true;
    garage.add(jamb);
  }
  const canopy = new T.Mesh(new T.BoxGeometry(17.72, 0.12, 0.73), trim);
  canopy.position.set(0, 1.66, 0.33);
  canopy.castShadow = canopy.receiveShadow = true;
  garage.add(canopy);
  const cache = new Map(),
    empty = new T.MeshLambertMaterial(),
    geo = new T.PlaneGeometry(1, 1);
  const slots = Array.from({ length: 60 }, () => {
    const shop = new T.Mesh(geo, empty);
    shop.receiveShadow = true;
    group.add(shop);
    return shop;
  });
  let cell = "";
  return (x, y) => {
    const id = Math.floor(x / 20) + "," + Math.floor(y / 20);
    if (id === cell) return;
    cell = id;
    let n = 0;
    for (const [index, record] of Object.entries(places[0])) {
      const [m, u, v, a, w] = anchors[index] ?? shops[index];
      if (
        m < 200 ||
        Math.abs(u - x) > 145 ||
        Math.abs(v - y) > 145 ||
        n === slots.length
      )
        continue;
      const obj = slots[n++];
      obj.visible = true;
      if (!cache.has(index))
        cache.set(
          index,
          storefront(
            [
              index === "37" ? "メゾン天満橋" : record[2],
              menus[index % menus.length][1],
            ],
            Number(index),
          ),
        );
      obj.material = cache.get(index);
      obj.position.set(u + 0.23 * Math.sin(a), 2.21, -v + 0.23 * Math.cos(a));
      obj.rotation.y = a;
      obj.scale.set(w, 4.38, 1);
    }
    while (n < slots.length) slots[n++].visible = false;
    const used = new Set(slots.filter((s) => s.visible).map((s) => s.material));
    for (const [k, mat] of cache)
      if (!used.has(mat)) {
        mat.map.dispose();
        mat.dispose();
        cache.delete(k);
      }
  };
}
