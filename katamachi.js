import * as T from "three";
import image from "./katamachi.jpg";
// Partial projection onto the street-facing edge, excluding the cropped upper storeys.
export function streetWall(mesh, refresh) {
  const map = new T.TextureLoader().load(image, () =>
    requestAnimationFrame(refresh),
  );
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const geo = new T.PlaneGeometry(1, 1, 48, 8);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const t = uv.getX(i),
      v = uv.getY(i);
    const s = t / (t + (1 - t) * 2.18);
    position.setXYZ(i, 198.94 - 26.91 * t, 0.35 + 17 * v, -584.53 + 13.52 * t);
    const farX = 1188 - 22 * v,
      nearX = 1561 - 64 * v;
    const farY = 985 - 491 * v,
      nearY = 1195 - 1070 * v;
    uv.setXY(
      i,
      (farX + (nearX - farX) * s) / 1600,
      1 - (farY + (nearY - farY) * s) / 1200,
    );
  }
  mesh.add(
    new T.Mesh(geo, new T.MeshBasicMaterial({ map, side: T.DoubleSide })),
  );
}

// Estimated west elevation. Retain PLATEAU below the visible five floors.
export function westWall(mesh, refresh) {
  const map = new T.TextureLoader().load(image, () =>
    requestAnimationFrame(refresh),
  );
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 16;
  const geo = new T.PlaneGeometry(1, 1, 1, 1);
  const { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i);
    position.setXYZ(
      i,
      200.87 + 8.99 * u,
      12.12 + 15.14 * v,
      -639.58 + 17.91 * u,
    );
    uv.setXY(
      i,
      (290 + 288 * u + v * (8 - 6 * u)) / 1600,
      1 - (718 + u * 2 - v * (227 + 8 * u)) / 1200,
    );
  }
  mesh.add(
    new T.Mesh(geo, new T.MeshBasicMaterial({ map, side: T.DoubleSide })),
  );
}
