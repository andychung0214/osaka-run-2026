import { complexion, attachEyes } from "./face.mjs";
import { bodyShape } from "./body-shape.mjs";
import { bindPaper } from "./bib.mjs";
import ambient from "./body-ao.json";
import { jersey, pattern } from "./jersey.mjs";
import * as T from "three";
import data from "./body14.json";
import { knit } from "./fabric";
const V = (...p) => new T.Vector3(...p),
  rest = data.rest.map((p) => V(...p));
const skin = complexion(data);
const attribute = (a, n) => new T.Float32BufferAttribute(a, n);
const geometry = new T.BufferGeometry(),
  { positions, uv, cloth } = bodyShape(data);
geometry.setIndex(data.indices);
geometry.setAttribute(
  "visibility",
  attribute(
    ambient.map((a) => a / 255),
    1,
  ),
);
geometry.setAttribute("position", attribute(positions, 3));
geometry.setAttribute("uv", attribute(uv, 2));
geometry.setAttribute("drape", attribute(cloth, 1));
geometry.setAttribute("skinIndex", new T.Uint16BufferAttribute(data.joints, 4));
geometry.setAttribute(
  "skinWeight",
  attribute(
    data.weights.map((w) => w / 10000),
    4,
  ),
);
geometry.computeVertexNormals();
// Weld shading across duplicated vertices at clothing colour boundaries.
const normals = geometry.attributes.normal,
  smooth = new Map(),
  keys = [];
for (let i = 0; i < normals.count; i++) {
  const k = positions.slice(i * 3, i * 3 + 3).join(",");
  keys.push(k);
  if (!smooth.has(k)) smooth.set(k, V());
  smooth.get(k).add(V().fromBufferAttribute(normals, i));
}
keys.forEach((k, i) => {
  const v = smooth.get(k).normalize();
  normals.setXYZ(i, v.x, v.y, v.z);
});
let attachBib;
const cut = pattern(positions, data, normals.array);
const fabric = knit();
const basis = rest.map((p, i) => {
  let target = rest[i + 1];
  if (i === 2) target = p.clone().add(V(0, 0.15, 0));
  if (i === 5 || i === 11) target = V(...data.finger);
  if (i === 8 || i === 14) target = V(...data.toes);
  if (i === 11 || i === 14) target.x *= -1;
  return target.clone().sub(p);
});
const garmentIndex = new T.Uint16BufferAttribute(
  data.indices.filter((i) => data.zone[i] === 1 || data.zone[i] === 2),
  1,
);
function make(city) {
  const geo = new T.BufferGeometry();
  for (const [name, attr] of Object.entries(geometry.attributes))
    geo.setAttribute(name, attr);
  geo.setIndex(geometry.index);
  const colors = attribute(new Float32Array(positions.length), 3);
  geo.setAttribute("color", colors);
  const shift = attribute(new Float32Array(positions.length), 3);
  const lining = attribute(new Float32Array(positions.length), 3);
  geo.setAttribute("clothShift", lining);
  const clothSim = jersey(cut),
    physique = { value: 0 },
    kit = { value: new T.Color() },
    bottom = { value: new T.Color() },
    pigment = { value: 1 },
    variant = { value: 0 };
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.76,
    side: T.DoubleSide,
  });
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  for (const m of [mat, depth])
    m.onBeforeCompile = (s) => {
      s.uniforms.physique = physique;
      s.vertexShader =
        "uniform float physique; varying vec3 shiftAmount; attribute float visibility;varying float ambientFactor;attribute float drape; attribute vec3 clothShift; varying vec3 textile; varying vec3 localBody;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `
 #include <begin_vertex>
 // Bind-pose variation is shared by the liner, outer material and shadow.
 float trunk=(1.-smoothstep(.17,.25,abs(position.x)))*smoothstep(-.14,.07,position.y)*(1.-smoothstep(.42,.57,position.y));
 transformed.x*=1.+physique*trunk;
 transformed.z*=1.+physique*trunk*.7;
 shiftAmount=clothShift;ambientFactor=visibility;localBody=position; textile=vec3(uv,drape);`,
        );
      s.vertexShader = s.vertexShader.replace(
        "#include <skinning_vertex>",
        "#include <skinning_vertex>\ntransformed += clothShift;",
      );
      if (m === mat) {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <normal_fragment_begin>",
          "#include <normal_fragment_begin>\n vec3 folded=cross(dFdx(vViewPosition),dFdy(vViewPosition)); if(textile.z>.5 && dot(folded,folded)>1e-15)normal=normalize(mix(normal,normalize(folded),.28));",
        );
        s.uniforms.topColor = kit;
        s.uniforms.shortsColor = bottom;
        s.uniforms.pigment = pigment;
        s.uniforms.variant = variant;
        s.uniforms.weave = { value: fabric.map };
        s.fragmentShader =
          "varying vec3 shiftAmount; varying float ambientFactor;uniform sampler2D weave; uniform vec3 topColor; uniform vec3 shortsColor; uniform float pigment;uniform float variant; varying vec3 textile; varying vec3 localBody;\n" +
          s.fragmentShader.replace(
            "#include <color_fragment>",
            `
 #include <color_fragment>
 float x=abs(localBody.x),y=localBody.y;
 float drapeAmount=length(shiftAmount);
 float sideShade=smoothstep(.105,.19,x);
 float hem=1.-smoothstep(.001,.006,abs(y-.117));

 if(variant>=0.){
   if(y<.096 && y>-.182){
     diffuseColor.rgb=shortsColor*(1.+.68*smoothstep(.143,.168,x));
     if(abs(y+.163)<.005)diffuseColor.rgb=mix(shortsColor,topColor,.68);
   }
   if(y>.096 && (y<.57 || (x>.085 && y<.589)) && (x<.191||y>.366)){
     float seam=abs(x-.136-.023*sin(8.*y));
     float edge=abs(y-.413-.24*x);
     vec3 dye=topColor*(1.-.38*smoothstep(.145,.167,x));
     if(variant==3.)dye=mix(dye,shortsColor,.85*smoothstep(.20,.25,y-.32*x));
     if(variant==4.)dye*=.6+.4*smoothstep(.08,.4,y);
     if(variant==5.&&abs(y-.434+.35*x)<.019)dye=mix(dye,vec3(.94,.96,.91),.78);
     if(variant==1.&&y>.38+.34*x)dye*=.56;
     if(variant==2.&&y>.405)dye*=.80+.18*sin(105.*y);
     if((seam<.005&&y>.11&&y<.41)||(edge<.006&&x>.05))dye=mix(dye,vec3(.81,.89,.83),.88);
     if(abs(y-.556)<.008)dye*=.43;
     diffuseColor.rgb=dye;
   }
 }
 if((variant==1.||variant==4.) && y<-.417 && y>-.707){diffuseColor.rgb=shortsColor*1.4;if(abs(y+.441)<.008||abs(y+.465)<.004)diffuseColor.rgb=topColor;}
 if(textile.z>.5){
 float crease=sin(y*123.+4.*sin(16.*localBody.x)+localBody.z*15.)*.07+sin(y*65.-x*42.)*.05;
 diffuseColor.rgb*=1.+crease*(1.-smoothstep(.12,.32,abs(y-.13)));
 float raised=sin(82.*x+32.*y+3.*sin(19.*y)+drapeAmount*230.);
 float stretch=smoothstep(.005,.018,drapeAmount);
 diffuseColor.rgb*=1.+.11*raised*stretch-.09*sideShade-.23*hem;
 if(variant>=0. && y>.125 && y<.425){
   float stitch=abs(x-.147+.012*sin(20.*y));
   diffuseColor.rgb*=1.-.21*(1.-smoothstep(.0008,.0035,stitch));
   // Ventilated rear panel, diagonal reflective trim and a damp spine.
   float vent=smoothstep(.10,.13,x)*(1.-smoothstep(.142,.16,x));
   float pin=length(fract(localBody.xy*vec2(148.,126.))-.5);
   float weaveFade=1.-smoothstep(.001,.006,fwidth(y));

   diffuseColor.rgb*=1.-.36*vent*weaveFade*(1.-smoothstep(.12,.28,pin));
   float piping=abs(y-.342+.34*x);
   if(variant==0.||variant==2.||variant==4.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.84,.81),.76*(1.-smoothstep(.002,.006,piping))*smoothstep(.08,.14,x));
   float damp=(1.-smoothstep(.018,.108,x)) * smoothstep(.2,.38,y);
   diffuseColor.rgb*=1.-.19*damp;
 }
 if(variant<0.&&y>.10&&y<.51){
 float quilt=fract(y*13.+.26*x+.09*sin(24.*localBody.x+9.*y));
 diffuseColor.rgb*=.72+.28*sin(3.14159*quilt);
 float pocket=abs(x-.102-.39*(y-.225));
 if(y<.295&&y>.164&&localBody.z>.06)diffuseColor.rgb*=.52+.48*smoothstep(.003,.009,pocket);
 if(x<.005&&localBody.z>.07)diffuseColor.rgb=vec3(.47,.49,.51);
 }
 }
 if(textile.z<.5 && y>-.69 && diffuseColor.r>diffuseColor.b*1.35){
    float blush=exp(-pow(abs(y-.678)*26.,2.))+exp(-pow(abs(y+.39)*23.,2.));
    diffuseColor.gb*=1.-.115*blush;
    diffuseColor.rgb+=vec3(.043,.013,.006)*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);
 }


 // Continue the ribbed collar across triangle and material boundaries.
 if(y>.527 && y<.639){
   float front=smoothstep(.012,.106,localBody.z);
   float neckline=.589-.018*front+.021*smoothstep(.008,.083,x);
   float collar=y-neckline;
   float trim=1.-smoothstep(.009,.012,abs(collar+.01));
   float stitch=cos(480.*x)*.036*(1.-smoothstep(.002,.01,fwidth(x)));
   vec3 ribbon=topColor*(.57+stitch);
   vec3 shirt=mix(diffuseColor.rgb,topColor,smoothstep(.527,.557,y));
   vec3 neck=vec3(.65,.393,.237)*pigment;
   neck*=.82+.18*smoothstep(0.,.021,collar);
   vec3 fabricTone=mix(shirt,ribbon,trim);
   vec3 finalTone=mix(fabricTone,neck,smoothstep(-.001,.001,collar));
   diffuseColor.rgb=mix(finalTone,diffuseColor.rgb,smoothstep(.601,.637,y));
 }
 if(localBody.z<.008 && y>.632 && y<.702 && x<.073){
   float hairline=.662+.010*smoothstep(.03,.067,x)+.002*sin(133.*x)+.0008*sin(847.*x);
   float fade=smoothstep(-.014,.009,y-hairline);
   vec3 nape=mix(vec3(.63,.383,.239)*pigment,vec3(.022,.012,.008),fade);
   diffuseColor.rgb=mix(diffuseColor.rgb,nape,smoothstep(.632,.639,y)*(1.-smoothstep(.681,.702,y))*(1.-smoothstep(.056,.073,x)));
 }

 // Smooth the polygonal hairline with a feathered, actor-dependent fringe.
 if (y>.715) {
   float temple=.759+.45*(localBody.z-.08);
   float hairLine=temple+.003*sin(47.*localBody.x+pigment*16.)-.006*smoothstep(.035,.077,x);
   float grain=sin(1187.*localBody.x+490.*localBody.z+sin(y*247.));
   float strand=grain*(1.-smoothstep(.00035,.0024,fwidth(localBody.x)));
   float hair=smoothstep(-.004,.002,y-hairLine+.001*strand);
   float coverage=smoothstep(.715,.744,y)*smoothstep(-.017,-.008,y-temple);
   vec3 temples=vec3(.659,.38,.226)*pigment;
   vec3 roots=vec3(.026,.014,.009)*(.89+strand*.16+sin(localBody.x*331.+123.*localBody.z)*.09);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(temples,roots,hair),coverage);
 }
 if(localBody.z>.117 && y>.737 && y<.761){
   float browCenter=.747+.003*sin((x-.018)*104.);
   float brow=(1.-smoothstep(.0018,.004,abs(y-browCenter)))*smoothstep(.009,.021,x)*(1.-smoothstep(.041,.056,x));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.044,.021,.015),brow*.87);
 }
 diffuseColor.rgb*=ambientFactor;diffuseColor.rgb*=mix(1.,texture2D(weave,textile.xy*vec2(8.,7.)).r*1.12,textile.z);
 `,
          );
      }
    };
  const body = new T.SkinnedMesh(geo, mat),
    bones = rest.map((p) => {
      const b = new T.Bone();
      b.position.copy(p);
      body.add(b);
      return b;
    });
  body.bind(new T.Skeleton(bones));
  const updateEyes = attachEyes(bones[2], rest[2]);
  let shade = 1;
  if (!geometry.userData.normalized) {
    body.normalizeSkinWeights();
    geometry.userData.normalized = true;
  }
  body.customDepthMaterial = depth;
  body.castShadow = body.receiveShadow = true;
  body.frustumCulled = false;
  // Both visible shells follow the same bones but have independent vertex positions.
  const shell = new T.BufferGeometry();
  for (const [name, attr] of Object.entries(geo.attributes))
    shell.setAttribute(name, attr);
  shell.setIndex(garmentIndex);
  shell.setAttribute("clothShift", shift);
  const outer = new T.SkinnedMesh(shell, mat);
  outer.bind(body.skeleton, body.bindMatrix);
  outer.customDepthMaterial = depth;
  outer.castShadow = outer.receiveShadow = true;
  outer.frustumCulled = false;
  body.add(outer);
  city.add(body);
  let identity;
  function tint(id, shirt, shorts, shoe, coat) {
    if (identity === id) return;
    identity = id;
    shade = [1.1, 0.78, 1.32, 0.94][Math.abs(id) % 4];
    pigment.value = shade;
    physique.value = 0.075 * Math.sin(id * 17.38);
    kit.value.set(shirt);
    bottom.value.set(shorts);
    variant.value = coat ? -1 : id % 6;
    clothSim.setShape(physique.value);
    const palette = [
      0xffffff,
      shirt,
      shorts,
      0xf2f5f4,
      Math.abs(id) % 3 ? 0x221914 : 0x382620,
      shoe,
    ].map((n) => new T.Color(n));
    const c = new T.Color();
    for (let i = 0; i < data.zone.length; i++) {
      const x = positions[3 * i],
        y = positions[3 * i + 1];
      let z = data.zone[i];
      if (coat && y < -0.12 && y > -0.69) z = 2;
      if (Math.abs(x) > 0.21 && y > 0.404 && y < 0.53) z = 1;
      if (coat && Math.abs(x) > 0.22 && y > 0.269 && y < 0.5) z = 1;
      c.copy(palette[z]);
      if (z === 0)
        c.setRGB(
          ...skin.slice(i * 3, i * 3 + 3).map((n) => n / 255),
          T.SRGBColorSpace,
        ).multiplyScalar(shade);
      if (z === 2 && Math.abs(x) > 0.166) c.multiplyScalar(1.75);
      if (z === 1) {
        if (Math.abs(x) > 0.153 && y < 0.4) c.multiplyScalar(0.56);
        if (y < 0.116 || y > 0.524) c.multiplyScalar(0.65);
        if (coat && Math.abs(x) > 0.18 && y > 0.488 && y < 0.505)
          c.multiplyScalar(0.92);
      }
      if (z === 4 && y < 0.677) c.set(0xd6a987).multiplyScalar(shade);
      if (z === 5 && y > -0.728) c.copy(palette[3]);
      if (z === 5 && y < -0.795) c.set(0xf2f4ed);
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    colors.needsUpdate = true;
  }
  function pose(points, t, contact) {
    for (let i = 0; i < bones.length; i++) {
      const b = bones[i],
        p = points[i],
        end =
          i === 2
            ? points[15]
            : i === 5
              ? points[16]
              : i === 8
                ? points[17]
                : i === 11
                  ? points[18]
                  : i === 14
                    ? points[19]
                    : points[i + 1];
      b.position.copy(p);
      const d = end.clone().sub(p);
      b.quaternion.setFromUnitVectors(
        basis[i].clone().normalize(),
        d.normalize(),
      );
      if (i === 2 && points.headYaw) b.rotateY(points.headYaw);
      if (i === 0)
        b.rotateY(
          Math.atan2(points[9].z - points[3].z, points[3].x - points[9].x),
        );
    }
    updateEyes(identity, t, shade);
    contact.joints = points;
    contact.rotation = body.rotation.y;
    contact.dress = () => {
      const neighbors = [];
      for (const other of contact.near) {
        const ratio = other.size / contact.size,
          up = V(0, 1, 0);
        const origin = V(other.x - contact.x, 0, contact.z - other.z)
          .applyAxisAngle(up, -body.rotation.y)
          .divideScalar(contact.size);
        const transform = (p) =>
          p
            .clone()
            .applyAxisAngle(up, other.rotation - body.rotation.y)
            .multiplyScalar(ratio)
            .add(origin);
        function capsule(start, end, r, joint = "body") {
          const axis = end.sub(start);
          neighbors.push({
            key: other.id + ":" + joint,
            start,
            axis,
            len: Math.max(1e-8, axis.lengthSq()),
            radius: r * ratio,
          });
        }
        if (other.joints) {
          for (const [a, b, r] of [
            [0, 1, 0.218],
            [3, 4, 0.073],
            [4, 5, 0.054],
            [9, 10, 0.073],
            [10, 11, 0.054],
            [5, 16, 0.054],
            [11, 18, 0.054],
            [6, 7, 0.098],
            [12, 13, 0.098],
            [7, 8, 0.073],
            [13, 14, 0.073],
            [1, 2, 0.112],
          ]) {
            capsule(
              transform(other.joints[a]),
              transform(other.joints[b]),
              r,
              a,
            );
          }
        } else
          capsule(
            origin.clone().setY(0.68 * ratio),
            origin.clone().setY(1.4 * ratio),
            0.23,
          );
      }
      if (clothSim.step(t, bones, shift.array, lining.array, neighbors))
        shift.needsUpdate = lining.needsUpdate = true;
      if (contact.paper) {
        const { surface, geometry, phase } = contact.paper;
        attachBib ??= bindPaper(surface, positions, data);
        attachBib(bones, shift.array, physique.value, geometry, phase);
      }
    };
  }
  return { body, pose, tint };
}
export function athletes(city, limit) {
  const pool = [];
  let used = 0,
    epoch = 0;
  return {
    reset() {
      used = 0;
      epoch++;
      for (const a of pool) a.body.visible = false;
    },
    draw(
      id,
      x,
      z,
      yaw,
      size,
      shirt,
      shorts,
      shoes,
      points,
      t,
      coat = false,
      contact,
    ) {
      if (used >= limit) return false;
      used++;
      let actor = pool.find((a) => a.id === id);
      if (!actor && pool.length < limit) {
        actor = make(city);
        pool.push(actor);
      }
      if (!actor)
        actor = pool
          .filter((a) => a.epoch !== epoch)
          .sort((a, b) => a.epoch - b.epoch)[0];
      actor.epoch = epoch;
      actor.id = id;
      actor.body.visible = true;
      actor.body.position.set(x, 0, z);
      actor.body.rotation.y = yaw;
      actor.body.scale.setScalar(size);
      actor.tint(id, shirt, shorts, shoes, coat);
      actor.pose(points, t, contact);
      return true;
    },
  };
}
export function runningHead(pose) {
  const [x, y, z] = pose("head");
  return V(-x, y + 0.026 - 0.095, z);
}
export function runningBones(pose) {
  const sample = (name) => {
    const [x, y, z] = pose(name);
    return V(-x, y + 0.026, z);
  };
  const hip = sample("lhipjoint").lerp(sample("rhipjoint"), 0.5);
  const neck = sample("lowerneck");
  const head = runningHead(pose);
  neck.y += 0.017;
  const points = [hip, neck, head];
  const tips = [];
  for (const side of ["l", "r"]) {
    const p = (name) => sample(side + name);
    const ankle = p("tibia");
    ankle.y = Math.max(0.097, ankle.y);
    points.push(
      p("clavicle"),
      p("humerus"),
      p("wrist"),
      p("hipjoint"),
      p("femur"),
      ankle,
    );
    tips.push(p("fingers"), p("toes"));
  }
  return [...points, points[2].clone().add(V(0, 0.1, 0)), ...tips];
}
export function cheeringBones(arms, sway = 0, bounce = 0, headYaw = 0) {
  const p = [V(0, 0.87, 0), V(0, 1.403, 0), V(0, 1.507, 0)],
    tips = [];
  for (const j of [1, -1]) {
    const [elbow, hand] = arms[j];
    p.push(
      V(0.168 * j, 1.36, 0),
      elbow,
      hand,
      V(0.097 * j, 0.85, 0),
      V(0.117 * j, 0.458, 0.044),
      V(0.124 * j, 0.079, 0.012),
    );
    tips.push(
      arms[j][2] ?? hand.clone().lerp(elbow, -0.2),
      V(0.12 * j, 0.035, 0.19),
    );
  }
  for (const i of [1, 2, 3, 9]) {
    p[i].x += sway;
    p[i].y += bounce;
  }
  const pose = [...p, V(sway, 1.617 + bounce, 0), ...tips];
  pose.headYaw = headYaw;
  return pose;
}
