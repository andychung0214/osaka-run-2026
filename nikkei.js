import * as T from "three";
import image from "./tenmabashi.jpg";
// DVMG, Tenmabashi - panoramio, CC BY 3.0. Reproject only the visible river-facing section.
export function nikkei(mesh, refresh) {
  const map = new T.TextureLoader().load(image, () =>
    requestAnimationFrame(refresh),
  );
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new T.MeshBasicMaterial({
    map,
    side: T.DoubleSide,
    color: new T.Color(1.55, 1.55, 1.55),
  });
  function panel(start, end, low, high, left, right, lo0, lo1, hi0, hi1) {
    const geo = new T.PlaneGeometry(1, 1, 48, 8);
    const { position, uv } = geo.attributes;
    for (let i = 0; i < position.count; i++) {
      const t = uv.getX(i),
        v = uv.getY(i);
      const k = start + (end - start) * t;
      const s = t / (t + ((1 - t) * (lo1 - hi1)) / (lo0 - hi0));
      position.setXYZ(
        i,
        84.54 + 54.19 * k,
        low + (high - low) * v,
        -508.29 + 16.01 * k,
      );
      const y0 = lo0 + (hi0 - lo0) * v,
        y1 = lo1 + (hi1 - lo1) * v;
      uv.setXY(
        i,
        (right + (left - right) * s) / 1600,
        1 - (y0 + (y1 - y0) * s) / 1200,
      );
    }
    mesh.add(new T.Mesh(geo, material));
  }
  panel(0.001, 0.73, 9.4, 35.8, 1, 607, 555, 570, 229, 78);
  panel(0.16, 0.68, 35.8, 41.79, 35, 445, 182, 76, 81, 0);
}
