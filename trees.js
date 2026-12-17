import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export function canopy() {
  let state = 38;
  const random = () =>
    (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  for (let j = 0; j < 62; j++) {
    const a = random() * 6.28,
      r = 96 * Math.sqrt(random()),
      x = 128 + Math.sin(a) * r,
      y = 128 + Math.cos(a) * r;
    const l = 0.23 + 0.21 * random() + 0.15 * (1 - y / 256);
    for (let i = 0; i < 48; i++) {
      ctx.fillStyle =
        "hsl(" +
        (65 + random() * 36) +
        " 32% " +
        (l * 100 + random() * 22) +
        "%)";
      ctx.beginPath();
      ctx.ellipse(
        x + random() * 50 - 25,
        y + random() * 50 - 25,
        2.5 + random() * 3.4,
        1 + random() * 1.4,
        random() * Math.PI,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
  }
  const map = new T.CanvasTexture(c);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  const geometry = mergeGeometries(
    Array.from({ length: 6 }, (_, i) =>
      new T.PlaneGeometry(2.15, 2.12, 3, 3)
        .rotateX((random() - 0.5) * 1.2)
        .rotateY((i * Math.PI) / 6)
        .translate(
          (random() - 0.5) * 0.54,
          (random() - 0.5) * 0.52,
          (random() - 0.5) * 0.58,
        ),
    ),
  );
  const material = new T.MeshStandardMaterial({
    roughness: 0.9,
    alphaToCoverage: true,
    map,
    alphaTest: 0.39,
    side: T.DoubleSide,
  });
  const batch = new T.InstancedMesh(geometry, material, 500);
  const breeze = { value: 0 };
  batch.userData.wind = breeze;
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map,
    alphaTest: 0.42,
    side: T.DoubleSide,
  });
  batch.customDepthMaterial = depth;
  for (const mat of [material, depth])
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.wind = breeze;
      shader.vertexShader =
        "uniform float wind;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ntransformed.x += (.016+.012*position.y)*sin(wind*1.8+instanceMatrix[3].x*.35+position.y*2.);",
        );
    };
  return batch;
}
