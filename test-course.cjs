const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { outputFiles } = require("esbuild").buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import * as T from "three";
 import {courseKit} from "./course-kit";
 import {streetTrees,canopy} from "./trees";
 const city=new T.Scene(),draw=courseKit(city);
 const [finish,marker]=city.children.filter(c=>c.isGroup);
 const leaves=canopy();city.add(leaves);
 const tree=streetTrees(city,leaves);
 const end=43332.9092527826;
 function local(s,x=0){return [x,s,0]}
 window.check=()=>{
 let markers=0;
 for(let m=0;m<end;m+=50){
   draw(m,end,local);
   tree([],0,0,0,m,end,local);
   if(marker.visible && m%1000===950){
    if(Math.abs(marker.position.z+50)>.001)throw Error("marker position "+m);
    markers++;
   }
   if(finish.visible!==(end-m<185))throw Error("finish visibility");
   city.traverse(b=>{
    if(b.isInstancedMesh&&b.count>b.instanceMatrix.count)throw Error("batch overflow");
   });
 }
 local.space=(s,x)=>x>0;
 draw(985,end,local);
 if(marker.position.x<0)throw Error("marker through building");
 local.space=()=>false;tree([],0,0,0,985,end,local);
 draw(985,end,local);
 if(marker.visible)throw Error("blocked marker");
 if(city.children.some(b=>b.isInstancedMesh&&b!==leaves&&b.count))throw Error("blocked prop");
 draw(end,end,local);
 if(!finish.visible||Math.abs(finish.position.z)>.001)throw Error("finish position");
 return markers;
 }
`,
  },
  bundle: true,
  write: false,
});
(async () => {
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: outputFiles[0].text });
    assert.equal(await page.evaluate(() => window.check()), 43);
    console.log(
      "43 GPS marker approaches, fallback placement, blocked props, capacity and finish position passed",
    );
  } finally {
    await browser.close();
  }
})();
