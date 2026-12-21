export function resolvePhoto(material) {
  material.onBeforeCompile = (shader) => {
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
 // Lift shadows already present in the original imagery before scene lighting.
 float brightness=dot(diffuseColor.rgb,vec3(.213,.715,.072));
 diffuseColor.rgb+=.095*sqrt(max(diffuseColor.rgb,vec3(0.)))*(1.-smoothstep(.06,.47,brightness));
 #endif`,
    );
  };
}
