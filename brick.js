import * as T from "three";
// Visible masonry and interpretation board from near2.jpg. Fence obscures
// the lower courses, so repeat a sample of masonry below the photographed band.
export function brickView(row, src, preview, refresh, views) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x20313b);
  const sun = new T.DirectionalLight(0xffe7c4, 2.2);
  sun.position.set(3, 5, 4);
  scene.add(sun, new T.HemisphereLight(0xd7ecff, 0xb79d89, 1.65));
  const photo = new T.MeshBasicMaterial({
    color: 0x936557,
    side: T.DoubleSide,
  });
  const iron = new T.MeshStandardMaterial({
    color: 0x574941,
    roughness: 0.63,
    metalness: 0.27,
  });
  const trim = new T.MeshStandardMaterial({ color: 0x433632 });
  function box(w, h, d, x, y, z, mat = iron) {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    part.position.set(x, y, z);
    scene.add(part);
    return part;
  }
  function panel(points, pixels) {
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(points.flat(), 3),
    );
    geo.setAttribute(
      "uv",
      new T.Float32BufferAttribute(
        pixels.flatMap(([x, y]) => [x / 900, 1 - y / 506]),
        2,
      ),
    );
    geo.setIndex(points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]);
    scene.add(new T.Mesh(geo, photo));
  }
  box(
    6.1,
    0.12,
    7.7,
    0,
    -0.07,
    0,
    new T.MeshStandardMaterial({ color: 0x847d70 }),
  );

  // Use one projection across the eaves. The image midpoint of the
  // gable lies 35% along its base because the left corner is farther away.
  function strip(count, point, project) {
    const vertices = [],
      pixels = [],
      indices = [];
    for (let i = 0; i <= count; i++) {
      const f = i / count;
      for (const h of [0, 1]) {
        vertices.push(...point(f, h));
        const [u, v] = project(f, h);
        pixels.push(u / 900, 1 - v / 506);
      }
      const j = 2 * i;
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(pixels, 2));
    geo.setIndex(indices);
    scene.add(new T.Mesh(geo, photo));
  }
  const front = (f, h) => [
    4 * f - 2,
    h ? 4.22 - 2.44 * Math.abs(f - 0.5) : 2.16,
    3,
  ];
  strip(48, front, (f, h) => {
    const k = f / (1.83 - 0.83 * f);
    const y = front(f, h)[1] - 3;
    return [49 + 349 * k, 192 - 46 * k - y * (65 + 27 * k)];
  });
  strip(
    32,
    (f, h) => [2, 2.16 + 0.84 * h, 3 - 6 * f],
    (f, h) => {
      const k = (2.6 * f) / (1 + 1.6 * f);
      return [398 + 205 * k, 146 + 55 * k + (1 - h) * (79 - 60 * k)];
    },
  );
  for (let j = 0; j < 3; j++) {
    const y = j * 0.72;
    for (let i = -2; i < 2; i++)
      panel(
        [
          [i, y + 0.72, 3],
          [i + 1, y + 0.72, 3],
          [i + 1, y, 3],
          [i, y, 3],
        ],
        [
          [284, 161],
          [365, 154],
          [365, 218],
          [284, 225],
        ],
      );
    for (let i = 3; i > -3; i--)
      panel(
        [
          [2, y + 0.72, i],
          [2, y + 0.72, i - 1],
          [2, y, i - 1],
          [2, y, i],
        ],
        [
          [284, 161],
          [365, 154],
          [365, 218],
          [284, 225],
        ],
      );
  }
  for (const side of [-1, 1])
    box(2.56, 0.13, 6.28, side * 1.05, 3.64, 0, trim).rotation.z =
      -side * Math.atan(0.61);

  for (const side of [-1, 1]) {
    for (let i = -6; i <= 6; i++) {
      box(2.56, 0.035, 0.038, side * 1.05, 3.723, i * 0.51, iron).rotation.z =
        -side * Math.atan(0.61);
    }
    box(0.09, 0.11, 6.28, side * 2.14, 2.92, 0, iron);
  }
  box(0.2, 0.16, 6.32, 0, 4.28, 0, trim);
  box(0.8, 2.58, 0.06, -0.1, 1.29, 3.04, trim);
  for (let i = 0; i <= 24; i++)
    box(0.036, 2.05, 0.048, -2.4 + i * 0.2, 1.025, 3.49);
  for (let i = 0; i <= 32; i++)
    box(0.048, 2.05, 0.036, 2.4, 1.025, 3.49 - i * 0.2);
  for (const h of [0.29, 1.78]) {
    box(4.86, 0.096, 0.078, 0, h, 3.49);
    box(0.078, 0.096, 6.46, 2.4, h, 0.29);
  }
  panel(
    [
      [-0.28, 1.83, 3.56],
      [1.18, 1.83, 3.56],
      [1.18, 0.61, 3.56],
      [-0.28, 0.61, 3.56],
    ],
    [
      [186, 288],
      [342, 274],
      [348, 421],
      [188, 418],
    ],
  );
  let loading = false;
  views.set(row.at, {
    yaw: 0.68,
    render(renderer, camera) {
      if (!loading) {
        loading = true;
        const load = (url) =>
          new T.TextureLoader().load(
            url,
            (map) => {
              map.colorSpace = T.SRGBColorSpace;
              map.anisotropy = 8;
              photo.color.set(0xffffff);
              photo.map = map;
              photo.needsUpdate = true;
              refresh();
            },
            undefined,
            () => {
              if (url !== src) load(src);
              else loading = false;
            },
          );
        load(preview(src));
      }
      const d = Math.max(9.7, 10 / camera.aspect);
      camera.position.set(0.53 * d, 2 + 0.22 * d, 0.85 * d);
      camera.fov = 48;
      camera.lookAt(0, 1.18, 0);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    },
  });
}
