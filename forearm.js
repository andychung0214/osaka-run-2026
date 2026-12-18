import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export function forearm(shaft, grip, side) {
  const palm = grip.clone().scale(-side, 1, 1).translate(0, -0.018, 0.025);
  if (side > 0) {
    const idx = palm.index.array;
    for (let i = 0; i < idx.length; i += 3)
      [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
  }
  const geo = mergeGeometries([shaft.clone().deleteAttribute("uv"), palm]);
  const p = geo.attributes.position,
    indices = [],
    weights = [],
    colors = [],
    uv = [];
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      x = p.getX(i),
      z = p.getZ(i);
    const w = T.MathUtils.smoothstep(y, -0.069, 0.12);
    weights.push(1 - w, w, 0, 0);
    indices.push(0, 1, 0, 0);
    const dorsal = Math.max(0, z / 0.14),
      u = x * side + 0.032 * y;
    const vein =
      Math.exp(-((u - 0.052 - 0.012 * Math.sin(y * 12)) ** 2) / 0.00026) *
      dorsal;
    if (i < shaft.attributes.position.count) {
      const ridge =
        Math.exp(-((u + 0.03) ** 2) / 0.00038) +
        0.6 * Math.exp(-((u - 0.017) ** 2) / 0.00016);
      p.setZ(
        i,
        z +
          0.006 * ridge * dorsal * Math.exp(-((y + 0.25) ** 2) / 0.104) +
          0.002 * vein,
      );
    }
    const shadow =
      1 -
      0.09 * vein -
      (side < 0 ? 0.29 : 0.09) * Math.exp(-((y + 0.048) ** 2) / 0.007);
    colors.push(
      shadow,
      shadow * (0.97 + 0.066 * vein + 0.06 * z),
      shadow * (0.92 + 0.18 * z),
    );
    uv.push(Math.atan2(x, z) / Math.PI, y * 2);
  }
  geo.computeVertexNormals();
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  const pixels = new Uint8Array(256 * 256);
  let seed = 531;
  for (let i = 0; i < pixels.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    pixels[i] = seed >>> 24;
  }
  const pores = new T.DataTexture(pixels, 256, 256, T.RedFormat);
  pores.wrapS = pores.wrapT = T.RepeatWrapping;
  pores.generateMipmaps = true;
  pores.minFilter = T.LinearMipmapLinearFilter;
  pores.magFilter = T.LinearFilter;
  pores.needsUpdate = true;
  const mesh = new T.SkinnedMesh(
    geo,
    new T.MeshPhysicalMaterial({
      color: 0xc18260,
      vertexColors: true,
      bumpMap: pores,
      bumpScale: 0.00017,
      roughness: 0.65,
      sheen: 0.14,
      sheenColor: 0xffb78c,
    }),
  );
  const elbow = new T.Bone(),
    wrist = new T.Bone();
  elbow.add(wrist);
  mesh.add(elbow);
  mesh.bind(new T.Skeleton([elbow, wrist]));
  mesh.frustumCulled = false;
  return { mesh, wrist };
}
