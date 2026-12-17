const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ offline: true });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
    p.setDefaultTimeout(20000);
    await p.goto(
      require("url").pathToFileURL(
        process.cwd() + "/release/osaka-2026-marathon-00000-02000.html",
      ).href,
    );
    await p.focus("#seek");
    await p.keyboard.press("End");
    await p.waitForSelector("#done");
    await p.waitForTimeout(1400);
    const assert = require("node:assert");
    assert.match(await p.innerText("#done"), /繼續試跑/);
    const files = require("node:fs")
      .readdirSync("release")
      .filter((n) => n.endsWith(".html"))
      .sort();
    assert.equal(files.length, 22);
    for (const [i, file] of files.entries()) {
      await p.goto(
        require("node:url").pathToFileURL(process.cwd() + "/release/" + file)
          .href,
      );
      await p.waitForSelector("canvas");
      assert.equal(await p.locator("#world #map").count(), 0);
      assert.equal(+(await p.inputValue("#seek")), 2000 * i);
      assert((await p.locator("#landmark option").count()) > 1);
      await p.selectOption("#landmark", { index: 1 });
      assert(+(await p.inputValue("#seek")) >= 2000 * i);
    }
    assert.deepEqual(errors, []);
    console.log("22 offline segments passed");
  } finally {
    await browser.close();
  }
})();
