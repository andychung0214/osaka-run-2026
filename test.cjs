const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1120, height: 700 },
    });
    page.on("pageerror", (e) => console.error(e.message.slice(0, 400)));
    page.on("console", (e) => {
      if (["error", "warning"].includes(e.type()))
        console.log(e.text().slice(0, 300));
    });
    const errors = [],
      photos = new Set();
    page.on("response", (response) => {
      const url = response.url();
      if (!url.includes("/images/") || !url.startsWith("http")) return;
      if (!response.ok()) errors.push(url);
      photos.add(url.split("/").pop());
    });
    page.on("console", (e) => {
      if (
        e.type() === "error" &&
        /GL_INVALID|Shader Error|WebGLProgram/.test(e.text())
      )
        errors.push(e.text().slice(0, 160));
    });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      const Audio = window.AudioContext;
      window.AudioContext = class extends Audio {
        constructor() {
          super();
          window.soundTest = this;
        }
      };
    });
    page.setDefaultNavigationTimeout(120000);
    await page.goto(
      process.argv[2] ||
        require("url").pathToFileURL(process.cwd() + "/work/offline.html").href,
    );
    page.setDefaultTimeout(80000);
    await page.waitForSelector("#play");
    await page.waitForSelector("#loading", { state: "hidden" });
    await page.waitForTimeout(650);
    await page.screenshot({ path: "check.png" });
    assert(await page.locator("canvas").count());
    if (process.argv[2]?.startsWith("http")) {
      await page.waitForFunction(() =>
        performance
          .getEntriesByType("resource")
          .some((r) => r.name.includes("/images/0-")),
      );
      assert(
        [...photos].some((v) => v.startsWith("0-") && v.endsWith("-wall.webp")),
      );
      assert(![...photos].some((v) => v.startsWith("8-")));
      const requested = [...photos].filter((x) =>
        /^(osaka|OSK_)/.test(x),
      ).length;
      assert(requested > 0 && requested < 99);
      console.log("Opening atlas textures", requested);
      const loaded = (prefix) =>
        page.waitForFunction(
          (prefix) =>
            performance
              .getEntriesByType("resource")
              .some(
                (r) =>
                  r.name.includes("/images/" + prefix) && r.responseEnd > 0,
              ),
          prefix,
        );
      await page.selectOption("#landmark", "118");
      await loaded("far-osakaa0255-");
      console.log("preview loaded");
      assert(![...photos].some((n) => n.startsWith("osakaa0255-")));
      await page.click("#photos");
      await page.selectOption("#building", "24");
      await page.click("#isolate");
      await loaded("osakaa0255-");
      console.log("Distant preview upgraded to full atlas on inspection");
      await page.selectOption("#section", "0");
    }
    assert.deepEqual(
      await page.evaluate(() => [
        getComputedStyle(document.querySelector("#play")).backgroundColor,
        getComputedStyle(document.querySelector("#km")).color,
        getComputedStyle(document.querySelector("#progress")).borderRightColor,
        document.querySelector("#dot").getAttribute("fill"),
      ]),
      ["rgb(18, 99, 65)", "rgb(80, 212, 154)", "rgb(80, 212, 154)", "#1d9962"],
    );
    assert.equal(await page.locator("#world #map").count(), 0);
    await page.click("#photos");
    assert.equal(await page.locator("#building option").count(), 99);
    assert.equal(await page.locator("#roofList option").count(), 707);
    await page.click("#roofView");
    if (process.argv[2]?.startsWith("http"))
      await page.waitForFunction(() =>
        performance
          .getEntriesByType("resource")
          .some((e) => e.name.includes("/images/roof1-") && e.responseEnd > 0),
      );
    await page.waitForTimeout(450);
    assert(
      await page
        .locator("#world canvas")
        .first()
        .evaluate((el) => el.width >= el.clientWidth * 3.2),
    );
    await page.screenshot({ path: "work/top7.png" });
    await page.click("#photos");
    await page.selectOption("#building", "2");
    assert.match(
      await page.getAttribute("#streetLink", "href"),
      /google.com\/maps/,
    );
    await page.click("#isolate");
    await page.waitForTimeout(500);
    await page.screenshot({ path: "work/single.png" });
    const canvas = page.locator("#world canvas").first();
    const beforeSpin = await canvas.screenshot();
    assert.ok(await canvas.evaluate((el) => el.width >= el.clientWidth * 1.9));
    await page.mouse.move(430, 300);
    await page.mouse.down();
    await page.mouse.move(690, 300, { steps: 4 });
    await page.mouse.up();
    assert.ok(!beforeSpin.equals(await canvas.screenshot()));
    assert.ok(await canvas.evaluate((el) => el.width >= el.clientWidth * 1.9));
    await page.click("#photos");
    await page.click("#inspect");
    await page.waitForTimeout(500);
    await page.screenshot({ path: "work/atlas.png" });
    await page.click("#photos");
    assert.equal(await page.locator("#photoList button").count(), 18);
    await page.locator("#photoList button").nth(1).click();
    await page.waitForSelector("#original");
    await page.screenshot({ path: "comparison.png" });
    await page.click("#hideRef");
    assert.equal(await page.locator("main.studying").count(), 0);
    for (const { at, id } of require("./photos.json")) {
      await page.selectOption("#landmark", String(at));
      assert.equal(+(await page.inputValue("#seek")), at);
      await page.screenshot({ path: "work/site" + id + ".png" });
    }
    await page.selectOption("#section", "0");
    await page.click("#watch");
    await page.waitForTimeout(850);
    await page.screenshot({ path: "watch.png" });
    assert.equal(await page.getAttribute("#watch", "aria-pressed"), "true");
    await page.keyboard.press("w");
    await page.keyboard.press("b");
    assert.equal(await page.getAttribute("#steady", "aria-pressed"), "true");
    await page.keyboard.press("b");
    await page.selectOption("#landmark", "544");
    await page.screenshot({ path: "work/bridge.png" });
    await page.selectOption("#landmark", "1164");
    await page.screenshot({ path: "work/sign7.png" });
    await page.selectOption("#landmark", "1381");
    await page.screenshot({ path: "work/fire11.png" });
    await page.selectOption("#landmark", "612");
    await page.screenshot({ path: "work/nikkei11.png" });
    await page.selectOption("#landmark", "716");
    await page.screenshot({ path: "work/photo8.png" });
    await page.selectOption("#landmark", "792");
    await page.screenshot({ path: "street.png" });
    await page.selectOption("#landmark", "0");
    await page.screenshot({ path: "hall.png" });
    await page.selectOption("#landmark", "1860");
    await page.screenshot({ path: "silver.png" });
    await page.selectOption("#landmark", "544");
    await page.screenshot({ path: "river.png" });
    await page.selectOption("#landmark", "1580");
    await page.screenshot({ path: "turn.png" });
    for (const option of await page
      .locator("#section option")
      .allTextContents()) {
      await page.selectOption("#section", { label: option });
    }
    await page.selectOption("#section", "0");
    await page.click("#sound");
    assert.equal(await page.getAttribute("#sound", "aria-pressed"), "true");
    await page.click("#play");
    await page.waitForFunction(() => window.soundTest.state === "running");
    await page.waitForFunction(
      () => +document.querySelector("#seek").value > 2,
    );
    await page.screenshot({ path: "work/stride24.png" });
    const strideStart = +(await page.inputValue("#seek"));
    await page.waitForFunction(
      (m) => +document.querySelector("#seek").value > m + 2,
      strideStart,
    );
    await page.screenshot({ path: "work/stride-late24.png" });
    await page.click("#watch");
    const before = +(await page.inputValue("#seek"));
    await page.waitForTimeout(900);
    assert(+(await page.inputValue("#seek")) > before);
    await page.click("#watch");
    await page.click("#play");
    await page.waitForFunction(() => window.soundTest.state === "suspended");
    assert(+(await page.inputValue("#seek")) > 0);
    await page.selectOption("#section", "2000");
    assert.equal(await page.inputValue("#seek"), "2000");
    await page.click("#next");
    assert.equal(await page.inputValue("#seek"), "2050");
    await page.setViewportSize({ width: 375, height: 780 });
    await page.click("#watch");
    await page.waitForTimeout(800);
    await page.screenshot({ path: "mobile-watch.png" });
    await page.click("#eye");
    await page.click("#sky");
    await page.screenshot({ path: "phone.png" });
    await page.focus("#seek");
    await page.keyboard.press("End");
    await page.waitForSelector("#done");
    assert.equal(await page.locator("#done.finish").count(), 1);
    await page.screenshot({ path: "work/finish-mobile24.png" });
    assert.equal(await page.innerText("#time"), "06:12:29");
    assert.deepEqual(errors, []);
    console.log("passed");
  } finally {
    await browser.close();
  }
})();
