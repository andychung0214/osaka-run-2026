import { wallPreview } from "./wall-preview";
import { resolvePhoto } from "./resolve-photo";
import * as T from "three";
import patches from "./ortho-assets";
import buildings from "./roofs.json";
import city from "./city.json";

export function roofLayer(group, refresh) {
  wallPreview(group, refresh);
  const targets = [],
    layers = patches.map((tile) => {
      const rows = [];
      buildings.forEach((b, i) => {
        if (Math.floor(b.at / 500) === tile.k) {
          targets[i] = [tile.k, rows.length];
          rows.push(b);
        }
      });
      return buildPatch(group, refresh, tile, rows);
    });
  const inspect = (i, renderer, aspect) => {
    const [k, n] = targets[i];
    layers.find((l) => l.k === k).draw(n, renderer, aspect);
  };
  inspect.update = (x, y) => {
    for (const layer of layers) layer.update(x, y);
  };
  return inspect;
}
function buildPatch(group, refresh, tile, roofs) {
  const backdrop = new T.MeshBasicMaterial({ color: 0x73818a });
  const material = new T.MeshBasicMaterial({
    color: 0xa7aaa8,
    side: T.DoubleSide,
  });
  resolvePhoto(material);
  let pending = false,
    retry = 0;
  function load() {
    if (pending || material.map || performance.now() < retry) return;
    pending = true;
    new T.TextureLoader().load(
      tile.url,
      (map) => {
        pending = false;
        backdrop.map = map;
        backdrop.needsUpdate = true;
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = 16;
        material.map = map;
        material.color.set(0xffffff);
        material.needsUpdate = true;
        refresh();
      },
      undefined,
      () => {
        pending = false;
        retry = performance.now() + 4000;
      },
    );
  }
  function update(x, y) {
    const dx = Math.max(tile.x - x, 0, x - tile.x - tile.dx * tile.width);
    const dy = Math.max(y - tile.y, 0, tile.y + tile.dy * tile.height - y);
    if (Math.hypot(dx, dy) < 430) load();
  }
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
      uv.push(
        (x / 10 - tile.x) / (tile.dx * tile.width),
        1 - (y / 10 - tile.y) / (tile.dy * tile.height),
      );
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
  studio.background = new T.Color(0x102333);
  const plane = new T.Mesh(
    new T.PlaneGeometry(tile.width * tile.dx, -tile.height * tile.dy),
    backdrop,
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(
    tile.x + (tile.width * tile.dx) / 2,
    -2,
    -tile.y - (tile.height * tile.dy) / 2,
  );
  studio.add(plane, new T.Mesh(single, material));
  const outline = new T.LineLoop(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0x7affbf, depthTest: false }),
  );
  outline.renderOrder = 3;
  studio.add(outline);
  let focused = -1;
  const box = new T.Box3(),
    v = new T.Vector3();
  return {
    k: tile.k,
    update,
    draw(i, renderer, aspect) {
      load();
      const [start, count] = ranges[i];
      if (focused !== i) {
        focused = i;
        const [, height, coords] = city[roofs[i].index];
        outline.geometry.dispose();
        outline.geometry = new T.BufferGeometry().setFromPoints(
          Array.from(
            { length: coords.length / 2 },
            (_, j) =>
              new T.Vector3(
                coords[j * 2] / 10,
                height / 10 + 0.1,
                -coords[j * 2 + 1] / 10,
              ),
          ),
        );
      }
      single.setDrawRange(start, count);
      box.makeEmpty();
      for (let j = start; j < start + count; j++)
        box.expandByPoint(
          v.fromBufferAttribute(single.attributes.position, indices[j]),
        );
      const center = box.getCenter(new T.Vector3()),
        size = box.getSize(v);
      const span = Math.max(18, size.x / aspect, size.z) * 0.94;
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
    },
  };
}
