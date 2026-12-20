const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
const { outputFiles } = require("esbuild").buildSync({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {Scene} from "three";
import {spectators} from "./spectators";
import {crowdMotion} from "./contacts.mjs";
const city=new Scene(),draw=spectators(city),frame=crowdMotion();
window.sample=(m,t)=>{
 const f=frame(t,m);
 const render=draw(m,t,(z,x)=>[x,z,0],43332.91,f);
 f.solve();render();f.dress();
 return {batches:city.children.filter(x=>x.isInstancedMesh).map(b=>[b.count,b.instanceMatrix.version,b.instanceColor?.version]),signs:city.children.filter(x=>x.visible && x.geometry?.type==="PlaneGeometry"&&!x.isInstancedMesh).length};
};`,
  },
  bundle: true,
  write: false,
});
(async () => {
  const browser = await chromium.launch({ channel: "msedge" });
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: outputFiles[0].text });
    const frames = await page.evaluate(() => [
      sample(0, 0),
      sample(0.05, 0.02),
      sample(45, 21),
      sample(69, 33),
      sample(1850, 801),
      sample(0, 0),
    ]);
    for (let i = 1; i < frames.length; i++)
      frames[i].batches.forEach(([, version, color], j) => {
        const previous = frames[i - 1].batches[j];
        assert(version > previous[1]);
        if (color != null) assert(color > previous[2]);
      });
    assert(frames[0].signs > 0);
    assert.equal(frames[4].signs, 0);
    assert(frames[4].batches.every((b) => b[0] === 0));
    assert.equal(frames[5].signs, frames[0].signs);
    console.log(
      "spectator transforms, colors, phones, shadows and sign visibility updated on all six frames",
    );
  } finally {
    await browser.close();
  }
})();
