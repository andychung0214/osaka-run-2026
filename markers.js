import * as T from "three";
// Approximate monument dimensions from the facing photograph. The recessed
// inscription samples the source image directly through its four corners.
export function markerView(row, src, preview, refresh, views) {
  const studio = new T.Scene();
  studio.background = new T.Color(0x172c39);
  const sun = new T.DirectionalLight(0xffefd0, 2.1);
  sun.position.set(-2, 4, 3);
  studio.add(sun, new T.HemisphereLight(0xe4f3ff, 0xd6c3af, 1.6));
  const stone = new T.MeshStandardMaterial({
    color: 0x928e89,
    roughness: 0.92,
  });
  function slab(w, h, d, x, y, z, mat = stone) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    studio.add(m);
  }
  slab(1.04, 0.07, 0.42, 0, -0.035, 0);
  slab(0.94, 0.64, 0.2, 0, 0.32, 0);
  for (const sign of [-1, 1]) slab(0.145, 0.64, 0.2, sign * 0.3975, 0.96, 0);
  slab(0.94, 0.14, 0.2, 0, 1.35, 0);
  slab(0.65, 0.4, 0.14, 0, 0.84, 0);
  const panel = new T.PlaneGeometry(0.609, 0.365);
  const uv = panel.attributes.uv;
  row.plate.forEach(([x, y], i) => uv.setXY(i, x / 500, 1 - y / 667));
  const surface = new T.MeshBasicMaterial({ color: 0x647889 });
  const face = new T.Mesh(panel, surface);
  face.position.set(0, 0.84, 0.072);
  studio.add(face);
  const base = new T.MeshStandardMaterial({ color: 0x727977, metalness: 0.66 });
  for (const x of [-0.28, 0.28])
    for (const y of [0.68, 1]) slab(0.012, 0.012, 0.01, x, y, 0.075, base);
  let loading = false;
  views.set(row.at, {
    yaw: 0.57,
    render(renderer, camera) {
      if (!loading) {
        loading = true;
        new T.TextureLoader().load(
          preview(src),
          (map) => {
            map.colorSpace = T.SRGBColorSpace;
            map.anisotropy = 8;
            surface.color.set(0xffffff);
            surface.map = map;
            surface.needsUpdate = true;
            refresh();
          },
          undefined,
          () => {
            loading = false;
          },
        );
      }
      const distance = Math.max(2.5, 1.28 / camera.aspect);
      camera.position.set(distance * 0.31, 1.01, distance);
      camera.fov = 51;
      camera.lookAt(0, 0.51, 0);
      camera.updateProjectionMatrix();
      renderer.render(studio, camera);
    },
  });
}
