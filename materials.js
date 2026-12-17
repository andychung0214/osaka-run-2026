// 材質取樣使用固定城市座標，避免移動鏡頭時紋理跟著滑動。
export function detail(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 cityPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\ncityPos=position;",
      );
    shader.fragmentShader =
      "varying vec3 cityPos;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
#include <color_fragment>
vec2 uvWall=vec2(cityPos.x+cityPos.z,cityPos.y);
float distFade=1.-smoothstep(22.,125.,length(vViewPosition));
vec2 grit=floor((cityPos.xz+vec2(0.,cityPos.y))*22.);
float grain=fract(52.982*fract(dot(fract(grit*.1031),vec2(3.31,5.84))+fract(grit.x*.17)*fract(grit.y*.311)))-.5;
if(cityPos.y<.001){
 diffuseColor.rgb*=.78+(1.-smoothstep(4.,36.,length(vViewPosition)))*grain*.25;
}else if(diffuseColor.b>diffuseColor.r*1.5){
 vec3 reflected=reflect(-normalize(vViewPosition),normal);
 float level=.45+.7*smoothstep(-.26,.44,reflected.y);
 float blinds=step(.72,fract(sin(dot(floor(uvWall/vec2(2.2,3.7)),vec2(12.31,61.64)))*4375.2));
 diffuseColor.rgb=diffuseColor.rgb*level+vec3(.1,.13,.15)*blinds;
 float frame=step(.967,fract(uvWall.x/1.4));
 float rail=step(.965,fract(uvWall.y*.82));
 float louver=step(.58,fract(uvWall.y*8.))*blinds;
 diffuseColor.rgb+=vec3(.14)*max(frame,rail)*distFade+vec3(.035)*louver*distFade;
 diffuseColor.rgb+=vec3(.04,.063,.082)*smoothstep(.1,.9,abs(reflected.y));
 diffuseColor.rgb*=.68+.32*smoothstep(0.,6.,cityPos.y);
}else{
 vec2 tiles=fract(uvWall*vec2(1.02,2.25));
 float joint=1.-smoothstep(.0,.032,min(tiles.x,tiles.y));
 diffuseColor.rgb*=1.-distFade*(joint*.2+grain*.065);
 diffuseColor.rgb*=.72+.28*smoothstep(0.,4.,cityPos.y);
}
`.replace(
          "reflect(-normalize(vViewPosition),normal)",
          "reflect(-normalize(vViewPosition),normalize(vNormal))",
        ),
      );
  };
}
