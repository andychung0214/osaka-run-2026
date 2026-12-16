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
    await page.goto(
      process.argv[2] ||
        require("url").pathToFileURL(process.cwd() + "/docs/index.html").href,
    );
    page.setDefaultTimeout(6000);
    await page.waitForSelector("#play");
    await page.waitForTimeout(650);
    await page.screenshot({ path: "check.png" });
    assert(await page.locator("canvas").count());
    await page.selectOption("#landmark", "0");
    await page.screenshot({ path: "hall.png" });
    await page.selectOption("#landmark", "1580");
    await page.screenshot({ path: "turn.png" });
    for (const option of await page
      .locator("#section option")
      .allTextContents()) {
      await page.selectOption("#section", { label: option });
    }
    await page.selectOption("#section", "0");
    await page.click("#play");
    await page.waitForTimeout(900);
    await page.click("#play");
    assert(+(await page.inputValue("#seek")) > 0);
    await page.selectOption("#section", "2000");
    assert.equal(await page.inputValue("#seek"), "2000");
    await page.click("#next");
    assert.equal(await page.inputValue("#seek"), "2050");
    await page.setViewportSize({ width: 375, height: 780 });
    await page.click("#eye");
    await page.click("#sky");
    await page.screenshot({ path: "phone.png" });
    await page.focus("#seek");
    await page.keyboard.press("End");
    await page.waitForSelector("#done");
    assert.equal(await page.innerText("#time"), "06:12:29");
    console.log("passed");
  } finally {
    await browser.close();
  }
})();
