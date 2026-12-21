const { chromium } = require("playwright");
const assert = require("node:assert/strict"),
  route = require("./route.json");
(async () => {
  const browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1120, height: 760 },
      hasTouch: true,
    });
    page.setDefaultTimeout(80000);
    page.setDefaultNavigationTimeout(120000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() =>
      performance.setResourceTimingBufferSize(2000),
    );
    await page.goto(
      process.argv[2] ||
        require("url").pathToFileURL(process.cwd() + "/work/offline.html").href,
    );
    await page.waitForSelector("#play");
    const total = route.at(-1)[0];
    const check = async (m) => {
      const result = await page.evaluate(() => {
        const el = (id) => document.getElementById(id);
        const dot = el("dot"),
          trail = el("trail").points,
          tip = trail.getItem(trail.length - 1);
        return [
          +el("seek").value,
          +el("section").value,
          el("km").textContent,
          el("time").textContent,
          dot.cx.baseVal.value,
          dot.cy.baseVal.value,
          tip.x,
          tip.y,
          parseFloat(el("progress").style.width),
          el("landmark").value,
        ];
      });
      const i = Math.min(Math.floor(m / 50), route.length - 2);
      const a = route[i],
        b = route[i + 1],
        v = (k) => a[k] + ((b[k] - a[k]) * (m - a[0])) / (b[0] - a[0]);
      const x = (v(2) - Math.min(...route.map((r) => r[2]))) * 91400,
        y = (Math.max(...route.map((r) => r[1])) - v(1)) * 111200;
      assert.ok(Math.abs(result[0] - m) < 0.011);
      assert.equal(result[1], Math.floor(m / 2000) * 2000);
      assert.equal(result[2], (m / 1000).toFixed(3) + " km");
      assert.equal(
        result[3],
        new Date(Math.round(v(6)) * 1000).toISOString().slice(11, 19),
      );
      for (let k of [4, 6])
        assert.ok(Math.hypot(result[k] - x, result[k + 1] - y) < 0.01);
      assert.ok(Math.abs(result[8] - (100 * m) / total) < 0.001);
      return result[9];
    };
    const values = (id) =>
      page
        .locator("#" + id + " option")
        .evaluateAll((opts) => opts.map((o) => o.value).filter(Boolean));
    await page.click("#photos");
    await page.click("#compare form button");
    assert.equal(await page.locator("#compare[open]").count(), 0);
    const stops = await values("landmark");
    assert.equal(new Set(stops).size, stops.length);
    for (const value of stops) {
      await page.selectOption("#landmark", value);
      assert.equal(await check(+value), value);
    }
    console.log(stops.length, "landmarks");
    for (const s of await values("section")) {
      await page.selectOption("#section", s);
      assert.equal(await check(+s), "");
    }
    for (const n of await values("rate")) {
      await page.selectOption("#rate", n);
      assert.equal(await page.inputValue("#rate"), n);
    }
    await page.selectOption("#landmark", "792");
    for (const button of [
      "mapMode",
      "mapMode",
      "sky",
      "sky",
      "sky",
      "steady",
      "steady",
      "eye",
      "eye",
      "watch",
      "watch",
      "sound",
      "sound",
    ]) {
      const control = page.locator("#" + button);
      const previous = await control.textContent();
      await control.click();
      await page.waitForFunction(
        ([id, old]) => document.getElementById(id).textContent !== old,
        [button, previous],
      );
      assert.equal(await check(792), "792");
    }
    await page.click("#prev");
    assert.equal(await check(742), "");
    await page.click("#next");
    await check(792);
    await page.click("#info");
    await page.waitForSelector("#street");
    await page.click("#closeInfo");
    await page.click("#full");
    await page.waitForFunction(() => !!document.fullscreenElement);
    await page.click("#full");
    await page.waitForFunction(() => !document.fullscreenElement);
    for (const [list, btn, data] of [
      ["building", "inspect", "lod2"],
      ["roofList", "roofRoad", "roofs"],
    ]) {
      await page.click("#photos");
      const records = require("./" + data + ".json");
      const verified = await page.evaluate(
        ({ list, links }) => {
          const el = document.getElementById(list);
          const anchor = document.getElementById(
            list === "building" ? "streetLink" : "roofLink",
          );
          return [...el.options].every((o, i) => {
            el.selectedIndex = i;
            el.dispatchEvent(new Event("change", { bubbles: true }));
            return (
              o.selected &&
              o.value === String(i) &&
              anchor.getAttribute("href") === links[i]
            );
          });
        },
        { list, links: records.map((b) => b.street) },
      );
      assert.ok(verified);
      console.log(records.length, list, "links passed");
      const id = (await values(list)).at(-1);
      await page.selectOption("#" + list, id);
      await page.click("#" + btn);
      await check(require("./" + data + ".json")[id].at);
    }
    for (const [i, at] of [
      0,
      ...require("./photos.json").map((r) => r.at),
      ...require("./nearby.json").map((r) => r.at),
    ].entries()) {
      await page.click("#photos");
      await page.locator("#photoList button").nth(i).click();
      await check(at);
      await page.waitForFunction(
        () => document.querySelector("#original").naturalWidth > 0,
      );
      if (process.argv[2]?.startsWith("http")) {
        assert.match(await page.getAttribute("#original", "src"), /\.webp$/);
        assert.match(await page.getAttribute("#fullPhoto", "href"), /\.jpg$/);
        assert(await page.isVisible("#fullPhoto"));
      }
      await page.click("#hideRef");
      assert.ok(await page.isHidden("#reference"));
    }
    console.log("photo buttons passed");
    if (process.argv[2]?.startsWith("http")) {
      await page.waitForFunction(
        () =>
          new Set(
            performance
              .getEntriesByType("resource")
              .filter((e) => e.name.endsWith("-wall.webp") && e.responseEnd > 0)
              .map((r) => r.name),
          ).size === 12,
      );
      console.log("12 projected photo crops loaded");
    }
    await page.selectOption("#landmark", "1151");
    await check(1151);
    await page.screenshot({ path: "work/sanyu24.png" });
    await page.selectOption("#landmark", "1201");
    await check(1201);
    await page.screenshot({ path: "work/katamachi24.png" });
    await page.selectOption("#landmark", "1994");
    await check(1994);
    await page.waitForSelector(".studying", { state: "attached" });
    await page.waitForTimeout(400);
    await page.screenshot({ path: "work/brickview24.png" });
    await page.selectOption("#landmark", "1266");
    await check(1266);
    await page.screenshot({ path: "work/marker24.png" });
    await page.click("#photos");
    await page.selectOption("#roofList", "0");
    await page.click("#localWall summary");
    assert((await values("wallFace")).length > 1);

    assert(
      await page.evaluate(() => {
        const panel = document
          .getElementById("localWall")
          .getBoundingClientRect();
        const input = document
          .getElementById("wallFile")
          .getBoundingClientRect();
        return input.left >= panel.left && input.right <= panel.right;
      }),
    );
    await page.setInputFiles("#wallFile", "photos/1.jpg");
    await page.waitForSelector("#compare", { state: "hidden" });
    await check(require("./roofs.json")[0].at);
    await page.click("#photos");
    await page.selectOption("#wallFace", "1");
    await page.waitForSelector("#compare", { state: "hidden" });
    await page.click("#photos");
    await page.click("#wallClear");
    assert(await page.isDisabled("#wallClear"));
    await page.click("#compare form button");
    console.log("local facade passed");
    await page.selectOption("#landmark", "716");
    await check(716);
    await page.selectOption("#landmark", "729");
    await check(729);
    await page.screenshot({ path: "work/kat12.png" });
    await page.selectOption("#landmark", "642");
    await check(642);
    await page.screenshot({ path: "work/bridge8.png" });

    for (const [width, height] of [
      [568, 320],
      [320, 495],
    ]) {
      await page.setViewportSize({ width, height });
      const missed = await page.evaluate(() =>
        [...document.querySelectorAll("main button,main select,#seek")]
          .filter((el) => {
            if (!el.offsetWidth) return false;
            const r = el.getBoundingClientRect();
            return (
              r.bottom > innerHeight ||
              r.right > innerWidth ||
              document.elementFromPoint(
                r.x + r.width * 0.5,
                r.y + r.height * 0.5,
              ) !== el
            );
          })
          .map((el) => el.id),
      );
      assert.deepEqual(missed, []);
    }
    await page.setViewportSize({ width: 375, height: 780 });
    await page.tap("#play");
    const bar = await page.locator("#seek").boundingBox();
    await page.mouse.move(bar.x + bar.width * 0.5, bar.y + bar.height * 0.5);
    await page.mouse.down();
    const held = await page.inputValue("#seek");
    await page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
        ),
    );
    assert.equal(await page.inputValue("#seek"), held);
    await page.mouse.up();
    await page.waitForFunction(
      (held) => +document.getElementById("seek").value > +held,
      held,
    );
    await page.tap("#play");
    await page.touchscreen.tap(
      bar.x + bar.width * 0.25,
      bar.y + bar.height * 0.5,
    );
    assert.equal(await page.getAttribute("#play", "aria-pressed"), "false");
    const paused = await page.inputValue("#seek");
    assert(+paused < +held && +paused > 0);
    console.log(
      "compact controls, drag suspension, resume and paused tap passed",
    );

    await page.selectOption("#landmark", "1860");
    assert.equal(await check(1860), "1860");
    await page.screenshot({ path: "work/mobile8.png" });
    await page.focus("#seek");
    await page.keyboard.press("End");
    await check(total);
    await page.click("#play");
    await page.waitForFunction(
      () => +document.getElementById("seek").value < 2000,
    );
    await page.click("#play");
    assert.deepEqual(errors, []);
    console.log("controls passed");
  } finally {
    await browser.close();
  }
})();
