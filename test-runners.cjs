const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { outputFiles } = require("esbuild").buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import {Scene,Matrix4,Vector3} from "three";
 import {runners} from "./runners";
 import {contactFrame} from "./contacts.mjs";
 import {runningPose} from "./motion";
 import {runningBones} from "./athletes";
 const city=new Scene(),draw=runners(city),angle=.46;
 window.testRunners=(m,t)=>{
 const frame=contactFrame();
 const placed=[];
 const original=frame.add;
 frame.add=(...args)=>{
 const actor=original(...args);
 placed.push(actor);
 return actor;
 };
 const render=draw(m,t,(z,x)=>[x,z,angle],43332.91,t*8.8,frame);
 frame.solve();render();frame.dress();
 const cap=city.getObjectByName("runner-cap"),band=city.getObjectByName("runner-band");
 const matrix=new Matrix4(),axis=new Vector3(0,1,0);
 const offset=(actor)=>{
 const {id,size,x,z}=actor;
 const rand=Math.abs(Math.sin(id*782.31)*54962)%1;
 const phase=t*8.8*(.95+rand*.1)+id;
 const p=runningBones(runningPose(phase))[2];
 p.x*=-1;p.z*=-1;
 return p.multiplyScalar(size).applyAxisAngle(axis,angle).add(new Vector3(x,0,-z));
 };
 const expected=placed.filter(a=>a.id===46||a.id%3===0).map(offset);
 const errors=[];
 for(let i=0;i<cap.count;i++){
 cap.getMatrixAt(i,matrix);
 const v=new Vector3().setFromMatrixPosition(matrix);
 errors.push(Math.min(...expected.map(x=>v.distanceTo(x))));
 }
 return [cap.count,expected.length,band.count,Math.max(0,...errors),city.getObjectByName("runner-face").count];
 };
 `,
  },
  bundle: true,
  write: false,
});
(async () => {
  const b = await chromium.launch({ channel: "msedge" });
  try {
    const p = await b.newPage();
    await p.addScriptTag({ content: outputFiles[0].text });
    const values = await p.evaluate(() =>
      [
        [0, 0],
        [32, 14],
        [81, 37],
        [4300, 1840],
        [43332, 19240],
        [0, 0],
      ].map((args) => testRunners(...args)),
    );
    for (const [caps, n, bands, error] of values) {
      assert.equal(caps, n);
      assert(bands >= caps);
      assert(error < 1e-5);
    }
    assert(values[0][4] > 40);
    assert.deepEqual(values[4], [0, 0, 0, 0, 0]);
    assert.deepEqual(values[0], values[5]);
    console.log(
      "Runner caps and headbands follow the head joint across detail changes, turns and seeks",
    );
  } finally {
    await b.close();
  }
})();
