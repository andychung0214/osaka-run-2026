import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export function forearm(shaft, grip, side) {
  const palm = new T.BufferGeometry();
  palm.setAttribute("position", new T.Float32BufferAttribute(grip.position, 3));
  palm.setIndex(grip.index);
  const skin = palm.attributes.position;
  for (let i = 0; i < skin.count; i++) {
    const y = skin.getY(i),
      x = skin.getX(i),
      z = skin.getZ(i);
    const wristBlend = 1 - T.MathUtils.smoothstep(y, 0.012, 0.123);
    skin.setXYZ(
      i,
      x * (1 + 0.184 * wristBlend),
      y,
      z * (1 + 0.33 * wristBlend) - 0.02 * wristBlend,
    );
  }
  palm.computeVertexNormals();
  palm.scale(-side, 1, 1).translate(0, -0.018, 0.025);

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

    const j = i - shaft.attributes.position.count;
    if (j < 0) {
      const w = T.MathUtils.smoothstep(y, -0.079, 0.021);
      weights.push(1 - w, w, 0, 0);
      indices.push(0, 25, 0, 0);
    } else {
      for (let k = 4 * j; k < 4 * j + 4; k++) {
        indices.push(1 + grip.joints[k]);
        weights.push(grip.weights[k]);
      }
    }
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
          0.004 * ridge * dorsal * Math.exp(-((y + 0.25) ** 2) / 0.104) +
          0.002 * vein +
          0.0035 *
            dorsal *
            Math.exp(-((u - 0.04 + 0.04 * Math.sin(y * 6)) ** 2) / 0.0018) *
            Math.exp(-((y + 0.33) ** 2) / 0.028),
      );
    }
    const shadow =
      1 -
      0.09 * vein -
      0.17 * Math.exp(-((y + 0.39) ** 2) / 0.00072) -
      (side < 0 ? 0.29 : 0.09) * Math.exp(-((y + 0.048) ** 2) / 0.007);
    colors.push(
      shadow,
      shadow * (0.97 + 0.066 * vein + 0.06 * z),
      shadow * (0.92 + 0.18 * z),
    );
    uv.push(Math.atan2(x, z) / Math.PI, y * 2);
  }
  geo.computeVertexNormals();
  // Estimate occlusion in the grip using nearby surface samples in the outward hemisphere.
  const first = shaft.attributes.position.count,
    normal = geo.attributes.normal;
  for (let i = first; i < p.count; i++) {
    let shadow = 0;
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    for (let j = first; j < p.count; j++) {
      const dx = p.getX(j) - x,
        dy = p.getY(j) - y,
        dz = p.getZ(j) - z,
        l = dx * dx + dy * dy + dz * dz;
      if (l > 0.009 || l < 0.000001) continue;
      const horizon =
        dx * normal.getX(i) + dy * normal.getY(i) + dz * normal.getZ(i);
      if (horizon > 0) shadow += (horizon / Math.sqrt(l)) * (1 - l / 0.009);
    }
    const occlusion = Math.max(0.48, Math.exp(-shadow * 0.032));
    const flush = Math.max(0, Math.min(1, (y - 0.19) * 6));
    colors[3 * i] *= occlusion;
    colors[3 * i + 1] *= occlusion * (1 - 0.106 * flush);
    colors[3 * i + 2] *= occlusion * (1 - 0.082 * flush);
  }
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

  // A relative morph keeps the extensor bulge, silhouette and shadow in sync.
  const flexed = geo.clone(),
    fp = flexed.attributes.position;
  for (let i = 0; i < shaft.attributes.position.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const tension =
      Math.exp(-(((y + 0.29) / 0.156) ** 2)) *
      T.MathUtils.smoothstep(-y, 0.085, 0.19);
    const dorsal = T.MathUtils.smoothstep(z, -0.045, 0.094);
    const tendon = Math.exp(-(((side * x + 0.034 + 0.067 * y) / 0.041) ** 2));
    fp.setXYZ(
      i,
      x * (1 + 0.024 * tension),
      y,
      z + tension * (0.009 * dorsal * tendon + 0.018 * z),
    );
  }
  flexed.computeVertexNormals();
  geo.morphTargetsRelative = true;
  for (const attr of ["position", "normal"]) {
    const delta = flexed.attributes[attr];
    for (let k = 0; k < delta.array.length; k++)
      delta.array[k] -= geo.attributes[attr].array[k];
    geo.morphAttributes[attr] = [delta];
  }
  const mesh = new T.SkinnedMesh(
    geo,
    new T.MeshPhysicalMaterial({
      color: 0xcf8966,
      vertexColors: true,
      bumpMap: pores,
      bumpScale: 0.00017,
      roughness: 0.57,
      clearcoat: 0.085,
      clearcoatRoughness: 0.44,
      sheen: 0.14,
      sheenColor: 0xffb78c,
    }),
  );
  // Position-based micro detail avoids a visible seam around the wrist.
  mesh.material.onBeforeCompile = (s) => {
    s.vertexShader =
      "varying vec3 dermis;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n dermis=position;",
      );
    s.fragmentShader =
      "varying vec3 dermis;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
 #include <color_fragment>
 vec2 p=dermis.xy+dermis.z*vec2(.17,.35);
 vec2 cell=floor(p*67.);
 float h=fract(sin(dot(cell,vec2(41.31,17.79)))*21831.);
 float spot=(1.-smoothstep(.02,.114,length(fract(p*67.)-vec2(.25+.5*h,.5))))*step(.935,h);
 float creaseMask=smoothstep(.02,.064,dermis.z)*(1.-smoothstep(.25,.32,dermis.y));
 float n=texture2D(bumpMap,p*.017).r-.5;
 float capillary=1.-smoothstep(.001,.008,abs(dermis.x+.025+.013*sin(24.*dermis.y)+.008*n));
 diffuseColor.rgb*=1.+.075*n;
 diffuseColor.rgb*=mix(vec3(1.),vec3(.87,.982,1.012),creaseMask*capillary);
 float knuckleY=.252-.033*smoothstep(.072,.13,abs(dermis.x))+.006*sin(43.*dermis.x);
 float joint=exp(-pow(abs(dermis.y-knuckleY)*38.,2.));
 float peak=exp(-pow(abs(dermis.y-knuckleY-.018)*58.,2.))*smoothstep(.006,.051,dermis.z);
 diffuseColor.rgb*=1.+peak*(.08+.08*cos(101.*dermis.x));

 float folds=abs(sin((dermis.y-knuckleY+sin(dermis.x*99.)*.0025)*333.));
 float knuckleCrease=(1.-smoothstep(.09,.46,folds))*joint*smoothstep(.015,.049,dermis.z);
 diffuseColor.rgb*=1.-.083*knuckleCrease;
 diffuseColor.gb*=1.-joint*.084;
 float fine=texture2D(bumpMap,p*1.4).r;
 float red=texture2D(bumpMap,p*.042).r;
 float tendon=sin(94.*dermis.x+sin(14.*dermis.y)+2.8*dermis.y);float relief=smoothstep(-.015,.062,dermis.z)*(1.-smoothstep(.15,.265,dermis.y));diffuseColor.rgb*=1.+relief*(.052*tendon+.034*(red-.5));float crease=1.-smoothstep(.0002,.0018,abs(dermis.y+.023+.009*sin(19.*dermis.x)));
 diffuseColor.rgb*=vec3(1.02,.99,.975)*(1.+.075*(fine-.5)-spot*.24-crease*.1);
 diffuseColor.gb*=.95+.085*red;
 float edgeLight=pow(clamp(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),0.,1.),3.);
 diffuseColor.rgb+=vec3(.064,.018,.008)*edgeLight;
 float veinFork=abs(dermis.x-.034+.014*sin(22.*dermis.y)-.065*dermis.y+.006*n);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.84,.94,.97),creaseMask*(1.-smoothstep(.001,.007,veinFork)));
 // Finger extensor tendons converge toward the wrist. Vary the
 // highlight across the hand independently of base pigmentation.
 float handMask=smoothstep(.02,.10,dermis.y)*(1.-smoothstep(.205,.25,dermis.y))*smoothstep(.018,.06,dermis.z);
 float cord=dermis.x/(.63+1.7*clamp(dermis.y,0.,.25));
 float line=abs(fract(cord/.061)-.5);
 diffuseColor.rgb*=1.+handMask*(.106*exp(-line*line*32.)-.045);
 float strapShade=1.-smoothstep(.065,.123,abs(dermis.y+.02));
 diffuseColor.rgb*=1.-.18*strapShade*smoothstep(.02,.085,dermis.z);

 `,
      );
    s.fragmentShader = s.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `
 #include <roughnessmap_fragment>
 float moisture=texture2D(bumpMap,dermis.xy*.128+dermis.z*.032).r;
 vec2 beadPos=p*49.;
 vec2 beadCell=floor(beadPos);
 float seedDrop=fract(sin(dot(beadCell,vec2(17.3,41.9)))*1541.16);
 vec2 bead=fract(beadPos)-vec2(.33+seedDrop*.32,.4+.15*sin(seedDrop*72.));
 float beadRadius=length(bead*vec2(1.,.73));
 float wet=(1.-smoothstep(.045,.145,beadRadius))*step(.78,seedDrop)*(1.-smoothstep(.15,.58,fwidth(beadPos.x)+fwidth(beadPos.y)));
 roughnessFactor=mix(clamp(.61-.18*moisture+.038*(fine-.5),.38,.68),.19,wet);
 `,
    );
    s.fragmentShader = s.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      `
 #include <normal_fragment_maps>
 vec3 beadNormal=dFdx(vViewPosition)*dFdx(wet)+dFdy(vViewPosition)*dFdy(wet);
 normal=normalize(normal+beadNormal*38.);
 `,
    );
  };

  const elbow = new T.Bone();
  const pivots = grip.pivots.map(
    ([x, y, z]) => new T.Vector3(-side * x, y - 0.018, z + 0.025),
  );
  const joints = pivots.map(() => new T.Bone());
  // Generic-hand indexes each chain from fingertip toward the wrist.
  joints.forEach((bone, k) => {
    const parent = k === 24 ? null : k % 5 === 4 || k === 23 ? 24 : k + 1;
    bone.position.copy(pivots[k]);
    if (parent !== null) bone.position.sub(pivots[parent]);
    (joints[parent] ?? elbow).add(bone);
  });
  mesh.add(elbow);
  mesh.normalizeSkinWeights();
  mesh.bind(new T.Skeleton([elbow, ...joints]));
  mesh.frustumCulled = false;
  function articulate(phase, lift) {
    const pulse = phase + side * 1.57 - 0.33;
    for (let d = 0; d < 4; d++) {
      const base = 5 * d;
      const curl =
        (0.076 + 0.044 * Math.sin(pulse - 0.107 * d)) * (1 - lift) +
        0.006 * lift;
      joints[base + 3].rotation.set(-curl, 0, -side * (d - 1.5) * 0.006 * lift);
      joints[base + 2].rotation.x = -curl * 0.84;
      joints[base + 1].rotation.x = -curl * 0.44;
    }
    const tension = (0.5 + 0.5 * Math.sin(pulse - 0.2)) * (1 - lift);
    joints[23].rotation.set(-0.09 * tension, 0, -side * 0.044 * tension);
    joints[22].rotation.x = -0.065 * tension;
    joints[21].rotation.z = -side * 0.081 * tension;
  }
  return { mesh, wrist: joints[24], articulate };
}
