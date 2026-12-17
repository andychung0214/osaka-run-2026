import * as T from "three";
// Tileable interlocking knit with a corresponding relief map.
export function knit() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const ctx = tile.getContext("2d");
  ctx.fillStyle = "#aaa";
  ctx.fillRect(0, 0, 128, 128);
  ctx.lineCap = "round";
  for (let y = -8; y < 136; y += 8)
    for (let x = 0; x < 128; x += 8) {
      for (const side of [-1, 1]) {
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = side === 1 ? "#fafafa" : "#ddd";
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 6);
        ctx.lineTo(x + 4 + side * 2.5, y);
        ctx.stroke();
      }
    }
  const map = new T.CanvasTexture(tile);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(7, 4);
  map.anisotropy = 4;
  return { map, bumpMap: map, bumpScale: 0.00085, roughness: 0.9 };
}
