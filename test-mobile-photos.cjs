const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    const failures = [];
    page.on("pageerror", (e) => failures.push(e.message));
    page.on("response", (r) => {
      if (!r.ok() && r.url().includes("/images/")) failures.push(r.url());
    });
    page.setDefaultTimeout(90000);
    await page.addInitScript(() =>
      performance.setResourceTimingBufferSize(2000),
    );
    await page.goto(process.argv[2], { timeout: 120000 });
    await page.waitForSelector("#loading", { state: "hidden" });
    const buttons = page.locator("#photoList button");
    assert.equal(await buttons.count(), 18);
    const loaded = new Set();
    for (let i = 0; i < 18; i++) {
      await page.tap("#photos");
      await buttons.nth(i).tap();
      const result = await page.locator("#original").evaluate(async (img) => {
        await img.decode();
        return [img.src, img.naturalWidth, img.naturalHeight];
      });
      assert.match(result[0], /\/images\/mobile-.*\.webp$/);
      assert(Math.max(...result.slice(1)) <= 800);
      assert.match(await page.getAttribute("#fullPhoto", "href"), /\.jpg$/);
      loaded.add(result[0]);
      if (i === 17) assert.match(await page.innerText("#caption"), /2014/);
      await page.tap("#hideRef");
    }
    await page.waitForFunction(
      () =>
        new Set(
          performance
            .getEntriesByType("resource")
            .filter(
              (e) =>
                e.name.includes("images/mobile-") &&
                e.name.endsWith("-wall.webp") &&
                e.responseEnd > 0,
            )
            .map((r) => r.name),
        ).size === 12,
    );
    console.log("12 mobile texture crops loaded");
    assert.equal(loaded.size, 18);
    assert.deepEqual(failures, []);
    console.log("18 mobile previews decoded and original links verified");
  } finally {
    await browser.close();
  }
})();
