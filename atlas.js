import { resolvePhoto } from "./resolve-photo";
import { nikkei } from "./nikkei";
import { streetWall, westWall } from "./katamachi";
import { roofLayer } from "./roofs";
import * as T from "three";
import models from "./lod2.json";
import assets from "./atlas-assets";
export const replaced = new Set(models.flatMap((b) => [b.index, ...b.extra]));

function geometry(rings) {
  const xyz = [],
    uv = [],
    indices = [];
  for (const ring of rings) {
    const normal = new T.Vector3(),
      v = new T.Vector3();
    for (let i = 0; i < ring.length; i++) {
      const p = ring[i],
        q = ring[(i + 1) % ring.length];
      normal.add(v.crossVectors(new T.Vector3(...p), new T.Vector3(...q)));
    }
    const components = normal.toArray().map(Math.abs);
    const axis = components.indexOf(Math.max(...components));
    const plane = ring.map(
      (p) => new T.Vector2(p[(axis + 1) % 3], p[(axis + 2) % 3]),
    );
    const offset = xyz.length / 3;
    for (const [x, y, z, u, v] of ring) {
      xyz.push(x, z, -y);
      uv.push(u, v);
    }
    for (const triangle of T.ShapeUtils.triangulateShape(plane, []))
      for (const i of triangle) indices.push(offset + i);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  return geo;
}
export function atlas(group, refresh) {
  const inspectRoof = roofLayer(group, refresh);
  let frame;
  const loader = new T.TextureLoader();
  const previews = JSON.parse("__DISTANT_ATLAS__");
  const distant = assets.map((url) =>
    url.startsWith("data:") ? undefined : previews[url.replace(/^\.\//, "")],
  );
  const meshes = models.map((b) => {
    const mesh = new T.Mesh(
      geometry(b.data),
      new T.MeshLambertMaterial({
        color: 0xbbb7ac,
        side: T.DoubleSide,
        flatShading: true,
        emissive: 0x141718,
      }),
    );
    resolvePhoto(mesh.material);
    if (b.uid.startsWith("bldg_6038b689")) westWall(mesh, refresh);
    if (b.uid.startsWith("bldg_7d04391d")) nikkei(mesh, refresh);
    if (b.uid.startsWith("bldg_cbd471b1")) streetWall(mesh, refresh);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  });

  // Re-rank pending work on every seek. Let inspected façades bypass distant views.
  let active = 0;
  const waiting = new Set();
  function drain() {
    const ordered = Array.from(waiting).sort((a, b) => a.priority - b.priority);
    for (const job of ordered) {
      if (!job.current()) {
        waiting.delete(job);
        continue;
      }
      if (active >= 5 && job.priority >= 0) break;
      waiting.delete(job);
      active++;
      job.run();
    }
  }
  function finish() {
    active--;
    queueMicrotask(drain);
  }
  const update = (x, y) => {
    inspectRoof.update(x, y);
    meshes.forEach((mesh, i) => {
      const [a, b] = models[i].center;
      const distance = Math.hypot(a - x, b - y);
      mesh.visible = distance < 410;
      const mat = mesh.material;
      const data = mesh.userData;
      const wantFull =
        distance < 105 || data.inspect || data.fallback || !distant[i];
      const url = wantFull ? assets[i] : distant[i];
      const priority = data.inspect ? -1 : distance;
      if (data.request) {
        data.request.priority = priority;
        if (!mesh.visible && waiting.delete(data.request)) data.request = null;
      }
      if (distance > 520) {
        data.request = null;
        data.inspect = false;
        data.loaded = null;
      }
      if (distance > 520 && mat.map) {
        mat.map.dispose();
        mat.map = null;
        mat.color.set(0xbbb7ac);
        mat.needsUpdate = true;
      }
      if (
        mesh.visible &&
        (!mat.map || (wantFull && data.loaded !== assets[i])) &&
        (!data.request || (wantFull && data.request.url !== url)) &&
        !(performance.now() < mesh.userData.retry)
      ) {
        const token = { url, current: () => data.request === token, priority };
        waiting.add(token);
        mesh.userData.request = token;
        token.run = () =>
          loader.load(
            url,
            (texture) => {
              finish();
              if (mesh.userData.request !== token) {
                texture.dispose();
                return;
              }
              mesh.userData.request = null;
              mat.map?.dispose();
              data.loaded = url;
              mat.map = texture;
              mat.needsUpdate = true;
              texture.colorSpace = T.SRGBColorSpace;
              texture.anisotropy = 16;
              mat.color.set(0xffffff);
              if (!frame)
                frame = requestAnimationFrame(() => {
                  frame = 0;
                  refresh();
                });
            },
            undefined,
            () => {
              finish();
              if (mesh.userData.request === token) {
                mesh.userData.request = null;
                if (url !== assets[i]) {
                  data.fallback = true;
                  requestAnimationFrame(refresh);
                } else mesh.userData.retry = performance.now() + 4000;
              }
            },
          );
      }
    });
    drain();
  };
  const studio = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 2000);
  update.inspect = (index, renderer, aspect, bearing) => {
    if (index < 0) return inspectRoof(-index - 1, renderer, aspect);
    const mesh = meshes[index];
    if (!mesh.userData.inspect) {
      mesh.userData.inspect = true;
      requestAnimationFrame(refresh);
    }
    studio.clear();
    const key = new T.DirectionalLight(0xfff6e5, 1.1);
    key.position.set(-Math.sin(bearing), 0.45, Math.cos(bearing));
    studio.add(
      mesh.clone(),
      new T.HemisphereLight(0xffffff, 0xf3f2ee, 2.65),
      key,
    );
    mesh.geometry.computeBoundingSphere();
    const { center, radius } = mesh.geometry.boundingSphere;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const distance = (radius * 4.5) / Math.min(1, aspect);
    camera.position
      .copy(center)
      .addScaledVector(
        new T.Vector3(-Math.sin(bearing), 0.22, Math.cos(bearing)),
        distance,
      );
    camera.lookAt(center);
    camera.setViewOffset(1000 * aspect, 1000, 0, 85, 1000 * aspect, 1000);
    renderer.render(studio, camera);
  };
  return update;
}
