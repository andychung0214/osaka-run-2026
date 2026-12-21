import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// The source mesh has dark pigmentation around one socket. Match mirrored
// skin vertices in bind space, retaining the original lighting and normals.
export function complexion(data) {
  const result = data.skin.slice();
  const left = [];
  const socket = (i) =>
    data.zone[i] === 0 &&
    data.positions[i * 3 + 2] > 900 &&
    Math.abs(data.positions[i * 3 + 1] - 7250) < 540;
  for (let i = 0; i < data.zone.length; i++)
    if (socket(i) && data.positions[i * 3] < 0) left.push(i * 3);
  const p = data.positions;
  for (let i = 0; i < data.zone.length; i++) {
    const k = i * 3;
    if (!socket(i) || p[k] <= 0) continue;
    let closest = Infinity,
      source;
    for (const j of left) {
      const distance =
        (p[k] + p[j]) ** 2 +
        (p[k + 1] - p[j + 1]) ** 2 +
        (p[k + 2] - p[j + 2]) ** 2;
      if (distance < closest) {
        closest = distance;
        source = j;
      }
    }
    if (closest < 2500)
      for (let j = 0; j < 3; j++) result[k + j] = data.skin[source + j];
  }
  return result;
}

const geometry = mergeGeometries(
  [-1, 1].map((side) =>
    new T.SphereGeometry(1, 24, 16)
      .scale(0.015, 0.009, 0.008)
      .translate(side * 0.031, 0.7268, 0.133),
  ),
);
export function attachEyes(head, rest) {
  const blink = { value: 0 },
    tone = { value: 1 };
  const material = new T.MeshStandardMaterial({ roughness: 0.38 });
  material.onBeforeCompile = (s) => {
    s.uniforms.blink = blink;
    s.uniforms.tone = tone;
    s.vertexShader =
      "varying vec3 eye;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\neye=position;",
      );
    s.fragmentShader =
      "varying vec3 eye;uniform float blink;uniform float tone;\n" +
      s.fragmentShader.replace(
        "#include <color_fragment>",
        `
    #include <color_fragment>
    vec2 p=vec2(abs(eye.x)-.031,eye.y-.727);
    float r=length(p);
    float lid=smoothstep(.00165,.0035,p.y+blink*.012+15.*p.x*p.x);
    float lower=smoothstep(.00325,.005,-p.y+10.*p.x*p.x);
    lid=max(lid,lower);
    vec3 iris=mix(vec3(.018,.011,.007),vec3(.105,.051,.021),smoothstep(.002,.004,r));
    vec3 eyeColor=mix(iris,vec3(.51,.44,.38),smoothstep(.005,.006,r));
    eyeColor*=.78-.35*lid;
    eyeColor+=vec3(.83)*(1.-smoothstep(.0006,.0017,length(p-vec2(sign(eye.x)*.002,.001))));
    diffuseColor.rgb=mix(eyeColor,vec3(.52,.285,.165)*tone,lid);
  `,
      );
  };
  const eyes = new T.Mesh(geometry, material);
  eyes.position.copy(rest).negate();
  head.add(eyes);
  return (id, t, shade) => {
    const phase = (t + 0.43 * Math.abs(id)) % 3.78;
    blink.value =
      1 - T.MathUtils.smoothstep(Math.abs(phase - 2.13), 0.015, 0.085);
    tone.value = shade;
  };
}
