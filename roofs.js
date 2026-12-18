import { wallPreview } from "./wall-preview";
import { resolvePhoto } from "./resolve-photo";
import * as T from "three";
import allTiles from "./roof-assets";
import buildings from "./roofs.json";
import city from "./city.json";

export function roofLayer(group, refresh) {
  wallPreview(group, refresh);
  const patches = new Map();
  const targets = buildings.map((b) => {
    const p = city[b.index][2];
    const lat = ((34.68629437 + p[1] / 1112000) * Math.PI) / 180;
    const row = Math.floor(
      ((1 - Math.asinh(Math.tan(lat)) / Math.PI) * 131072) / 8,
    );
    if (!patches.has(row)) patches.set(row, []);
    const patch = patches.get(row);
    return [row, patch.push(b) - 1];
  });
  const renderers = new Map();
  for (const [row, roofs] of patches) {
    const coords = roofs.flatMap((b) => {
      const p = city[b.index][2],
        pts = [];
      for (let i = 0; i < p.length; i += 2) {
        const lat = ((34.68629437 + p[i + 1] / 1112000) * Math.PI) / 180;
        pts.push([
          Math.floor(((135.52055064 + p[i] / 914000 + 180) / 360) * 262144),
          Math.floor((1 - Math.asinh(Math.tan(lat)) / Math.PI) * 131072),
        ]);
      }
      return pts;
    });
    const bounds = [0, 1].map((k) => {
      const a = coords.map((p) => p[k]);
      return [Math.min(...a), Math.max(...a)];
    });
    const tiles = allTiles.filter((t) =>
      bounds.every(([lo, hi], k) => t[k] >= lo && t[k] <= hi),
    );
    renderers.set(row, buildPatch(group, refresh, tiles, roofs));
  }
  return (i, renderer, aspect) => {
    const [row, n] = targets[i];
    renderers.get(row)(n, renderer, aspect);
  };
}
function buildPatch(group, refresh, tiles, roofs) {
  const left = Math.min(...tiles.map((t) => t[0])),
    top = Math.min(...tiles.map((t) => t[1]));
  const width = Math.max(...tiles.map((t) => t[0])) - left + 1,
    height = Math.max(...tiles.map((t) => t[1])) - top + 1;
  const canvas = document.createElement("canvas");
  canvas.width = width * 256;
  canvas.height = height * 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#a7aaa8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 16;
  Promise.all(
    tiles.map(async ([x, y, uri]) => {
      const img = new Image();
      img.src = uri;
      await img.decode();
      ctx.drawImage(img, (x - left) * 256, (y - top) * 256);
    }),
  ).then(() => {
    map.needsUpdate = true;
    refresh();
  });
  const material = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  resolvePhoto(material);
  const positions = [],
    uv = [],
    indices = [];
  const ranges = roofs.map(({ index }) => {
    const [, h, p, tri] = city[index],
      base = positions.length / 3,
      start = indices.length;
    for (let i = 0; i < p.length; i += 2) {
      const x = p[i],
        y = p[i + 1];
      positions.push(x / 10, h / 10 + 0.063, -y / 10);
      const lat = ((34.68629437 + y / 1112000) * Math.PI) / 180;
      const u = ((135.52055064 + x / 914000 + 180) / 360) * 262144;
      const v = (1 - Math.asinh(Math.tan(lat)) / Math.PI) * 131072;
      uv.push((u - left) / width, 1 - (v - top) / height);
    }
    for (const t of tri) indices.push(base + t);
    return [start, tri.length];
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(geometry, material);
  group.add(mesh);
  const studio = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
  const single = geometry.clone();
  studio.add(new T.Mesh(single, material));
  const box = new T.Box3(),
    v = new T.Vector3();
  return (i, renderer, aspect) => {
    const [start, count] = ranges[i];
    single.setDrawRange(start, count);
    box.makeEmpty();
    for (let j = start; j < start + count; j++)
      box.expandByPoint(
        v.fromBufferAttribute(single.attributes.position, indices[j]),
      );
    const center = box.getCenter(new T.Vector3()),
      size = box.getSize(v);
    const span = Math.max(size.x / aspect, size.z) * 0.74;
    camera.position.copy(center);
    camera.position.y += 500;
    camera.position.z += span * 0.12;
    camera.rotation.x = -Math.PI / 2;
    camera.left = -span * aspect;
    camera.right = span * aspect;
    camera.top = span;
    camera.bottom = -span;
    camera.updateProjectionMatrix();
    renderer.render(studio, camera);
  };
}
