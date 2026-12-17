import { nikkei } from "./nikkei";
import { streetWall } from "./katamachi";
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
  const meshes = models.map((b) => {
    const mesh = new T.Mesh(
      geometry(b.data),
      new T.MeshBasicMaterial({ color: 0xbbb7ac, side: T.DoubleSide }),
    );
    mesh.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
 #include <map_fragment>
 #ifdef USE_MAP
 vec2 texel = 1.0 / vec2(textureSize(map,0));
 vec2 dx=vec2(texel.x,0.),dy=vec2(0.,texel.y);
 float zoom=1.0-smoothstep(.6,1.5,max(length(dFdx(vMapUv)/texel),length(dFdy(vMapUv)/texel)));
 if(zoom>0.0){
 // Catmull-Rom reconstruction with nine bilinear samples.
 vec2 p=vMapUv/texel-.5;
 vec2 f=fract(p),base=(floor(p)+.5)*texel;
 vec2 w0=f*(-.5+f*(1.-.5*f));
 vec2 w3=.5*f*f*(f-1.);
 vec2 w2=f*(.5+f*(2.-1.5*f));
 vec2 mid=1.-w0-w3;
 vec2 c=base+texel*w2/mid;
 vec3 sum=vec3(0.);
 for(int i=0;i<3;i++){
 float y=i==0?base.y-texel.y:(i==1?c.y:base.y+2.*texel.y);
 float wy=i==0?w0.y:(i==1?mid.y:w3.y);
 sum+=wy*(w0.x*textureLod(map,vec2(base.x-texel.x,y),0.).rgb+
 mid.x*textureLod(map,vec2(c.x,y),0.).rgb+
 w3.x*textureLod(map,vec2(base.x+2.*texel.x,y),0.).rgb);
 }
 diffuseColor.rgb+=zoom*clamp(sum-diffuseColor.rgb,vec3(-.04),vec3(.04));
 }
 #endif`,
      );
    };
    if (b.uid.startsWith("bldg_7d04391d")) nikkei(mesh, refresh);
    if (b.uid.startsWith("bldg_cbd471b1")) streetWall(mesh, refresh);
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  });
  const update = (x, y) =>
    meshes.forEach((mesh, i) => {
      const [a, b] = models[i].center;
      const distance = Math.hypot(a - x, b - y);
      mesh.visible = distance < 410;
      const mat = mesh.material;
      if (distance > 520 && mat.map) {
        mat.map.dispose();
        mat.map = null;
        mat.needsUpdate = true;
      }
      if (mesh.visible && !mat.map) {
        mat.map = loader.load(assets[i], (texture) => {
          if (texture !== mat.map) return;
          texture.colorSpace = T.SRGBColorSpace;
          texture.anisotropy = 8;
          mat.color.set(0xffffff);
          if (!frame)
            frame = requestAnimationFrame(() => {
              frame = 0;
              refresh();
            });
        });
        mat.needsUpdate = true;
      }
    });
  const studio = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 2000);
  update.inspect = (index, renderer, aspect, bearing) => {
    if (index < 0) return inspectRoof(-index - 1, renderer, aspect);
    const mesh = meshes[index];
    studio.clear();
    studio.add(mesh.clone());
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
