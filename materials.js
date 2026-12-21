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
vec3 N=normalize(cross(dFdx(cityPos),dFdy(cityPos)));vec2 uvWall=vec2(abs(N.x)>abs(N.z)?cityPos.z:cityPos.x,cityPos.y);
float distFade=1.-smoothstep(22.,125.,length(vViewPosition));
vec2 grit=floor((cityPos.xz+vec2(0.,cityPos.y))*22.);
float grain=fract(52.982*fract(dot(fract(grit*.1031),vec2(3.31,5.84))+fract(grit.x*.17)*fract(grit.y*.311)))-.5;
if(cityPos.y<.001){
 vec2 asphalt=cityPos.xz;
 vec2 a=floor(asphalt*4.);
 float aggregate=fract(sin(dot(a,vec2(5.71,12.125)))*3154.12)-.5;
 float stone=(1.-smoothstep(.025,.082,fwidth(asphalt.x)+fwidth(asphalt.y)))*grain;
 float mottling=sin(asphalt.x*1.34+sin(asphalt.y*2.7))*cos(asphalt.y*.91+asphalt.x*.73);
 // Road patchwork at two scales with filtered aggregate at grazing angles.
 vec2 patchUV=asphalt*vec2(.17,.075);
 patchUV.x+=.002*sin(7.*asphalt.y)+.005*cos(.6*asphalt.y);
 vec2 panelID=floor(patchUV);
 float repair=fract(sin(dot(panelID,vec2(8.14,43.23)))*4731.);
 float fillEdge=smoothstep(.002,.016,min(abs(fract(patchUV.x)-.5),abs(fract(patchUV.y)-.5)));
 diffuseColor.rgb*=1.-.115*distFade*step(.78,repair)*fillEdge;
 float cut=abs(fract(asphalt.x*.093+.0008*sin(asphalt.y*4.))-.5);
 float seam=1.-smoothstep(.0008,.002+fwidth(cut),cut);
 // Filtered mineral glints on aggregate at low viewing angles.
 float grazing=pow(1.-clamp(abs(dot(normalize(vViewPosition),normalize(vNormal))),0.,1.),5.);
 float sheenMask=smoothstep(-.32,.44,mottling+.45*aggregate);
 diffuseColor.rgb+=vec3(.025,.034,.049)*grazing*sheenMask*distFade;
 diffuseColor.rgb*=.79+distFade*(stone*.39+aggregate*.09+mottling*.045-seam*.125);
}else if(diffuseColor.b>diffuseColor.r*1.5){
 vec3 reflected=reflect(-normalize(vViewPosition),normal);
 float skyEdge=smoothstep(.04,.48,reflected.y);
 float fresnel=pow(clamp(1.-abs(dot(normalize(vViewPosition),normalize(vNormal))),0.,1.),4.);
 diffuseColor.rgb+=vec3(.075,.113,.15)*skyEdge*fresnel;
 float level=.45+.7*smoothstep(-.26,.44,reflected.y);
 float blinds=step(.72,fract(sin(dot(floor(uvWall/vec2(2.2,3.7)),vec2(12.31,61.64)))*4375.2));
 diffuseColor.rgb=diffuseColor.rgb*level+vec3(.1,.13,.15)*blinds;

 // Vary glazing and partial shades by bay and floor in fixed city coordinates.
 vec2 bay=uvWall/vec2(2.8,3.8);
 float tint=fract(sin(dot(floor(bay),vec2(18.02,36.4)))*735.21);
 float shadeEdge=.36+.38*fract(tint*23.);
 float blind=smoothstep(shadeEdge-.012,shadeEdge+.012,fract(bay.y))*step(.79,tint);
 diffuseColor.rgb*=mix(vec3(.84,.92,.98),vec3(1.12,1.09,1.05),tint);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.336,.29),blind*distFade*.56);
 float frame=(1.-smoothstep(.006,.023+fwidth(uvWall.x)*.18,abs(fract(uvWall.x/1.4+.5)-.5)))*(1.-smoothstep(.06,.45,fwidth(uvWall.x)));
 float rail=(1.-smoothstep(.006,.026,abs(fract(uvWall.y*.82+.5)-.5)))*(1.-smoothstep(.06,.45,fwidth(uvWall.y)));
 float louver=(.5+.5*cos(uvWall.y*50.265))*(1.-smoothstep(.014,.063,fwidth(uvWall.y)))*blinds;
 float horizon=1.-smoothstep(.025,.09,abs(reflected.y-.085-.05*sin(uvWall.x*.83)));
 diffuseColor.rgb*=1.-.16*horizon*distFade;
 diffuseColor.rgb+=vec3(.14)*max(frame,rail)*distFade+vec3(.035)*louver*distFade;
 diffuseColor.rgb+=vec3(.04,.063,.082)*smoothstep(.1,.9,abs(reflected.y));
 diffuseColor.rgb*=.68+.32*smoothstep(0.,6.,cityPos.y);
}else{
 vec2 tiles=fract(uvWall*vec2(1.02,2.25));
 vec2 gap=min(tiles,1.-tiles);float joint=(1.-smoothstep(.003,.027,min(gap.x,gap.y)))*(1.-smoothstep(.08,.25,fwidth(uvWall.y)));float panel=fract(sin(dot(floor(uvWall*vec2(1.02,2.25)),vec2(8.15,17.38)))*743.6);diffuseColor.rgb*=.958+.081*panel;
 diffuseColor.rgb*=1.-distFade*(joint*.2+grain*.065);
 float streak=sin(uvWall.x*35.+.45*sin(uvWall.y*1.7))*sin(uvWall.x*11.);
 float weathering=(1.-smoothstep(.06,2.7,cityPos.y))*(.12+.06*streak);
 diffuseColor.rgb*=vec3(1.,.985,.973)*(1.-weathering*distFade);
 diffuseColor.rgb*=.72+.28*smoothstep(0.,4.,cityPos.y);
}
`.replace(
          "reflect(-normalize(vViewPosition),normal)",
          "reflect(-normalize(vViewPosition),normalize(vNormal))",
        ),
      );
  };
}
