const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const { outputFiles } = buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import * as T from "three";
import {cheeringBones,athletes} from "./athletes";
import {crowdMotion} from "./contacts.mjs";
const city=new T.Scene(),actors=athletes(city,3),frame=crowdMotion();
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1080,400);
document.body.style.margin=0;
document.body.appendChild(renderer.domElement);
const camera=new T.OrthographicCamera(-.58,.58,.215,-.215,.01,100);
city.background=new T.Color(0x8899aa);
const sun=new T.DirectionalLight(0xffe8cd,2.3);
sun.position.set(3,5,3);
city.add(new T.HemisphereLight(0xe6f1ff,0xd9c2b0,1.9),sun);
for(let k=0;k<3;k++){
 const arm={};
 for(const side of [-1,1])arm[side]=[new T.Vector3(side*.26,1.09,.05),new T.Vector3(side*.21,.89,.16)];
 const b=cheeringBones(arm,0,0,(k-1)*.43);
 const f=frame(k/2,k);
 const a=f.add([0,0,0],1,true,null,'s'+k,[]);
 actors.draw(3+k,(k-1)*.38,0,0,1,0x167455,0x112233,0x999999,b,k/2,true,a);
}
camera.position.set(0,1.497,4);camera.lookAt(0,1.497,0);renderer.render(city,camera);
// Project both eye centers from bind space. Measure skin and lids together so
// an accidentally blackened socket cannot pass the geometry-only checks.
const canvas=document.createElement("canvas");
canvas.width=1080;canvas.height=400;
const ctx=canvas.getContext("2d");
ctx.drawImage(renderer.domElement,0,0);
window.luminance=[-1,1].map(side=>{
 const x=540+Math.round(side*.031*1080/1.16);
 const y=200-Math.round((1.507+.7268-.697495-1.497)*400/.43);
 const data=ctx.getImageData(x-17,y-12,34,24).data;
 let sum=0;
 for(let i=0;i<data.length;i+=4)sum+=.213*data[i]+.715*data[i+1]+.072*data[i+2];
 return sum/(34*24);
});
`,
  },
  bundle: true,
  write: false,
});
(async () => {
  const browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1080, height: 400 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    await p.addScriptTag({ content: outputFiles[0].text });
    const [a, b] = await p.evaluate(() => window.luminance);
    await p.screenshot({ path: "work/portrait24.png" });
    console.log("Orbital luminance", a, b);
    assert.deepEqual(errors, []);
    assert(Math.min(a, b) > 65 && Math.min(a, b) / Math.max(a, b) > 0.72);
  } finally {
    await browser.close();
  }
})();
