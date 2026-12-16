const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    channel: "msedge",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ offline: true });
    p.on("pageerror", (e) => console.log(e.message.slice(0, 120)));
    p.setDefaultTimeout(6500);
    await p.goto(
      require("url").pathToFileURL(
        process.cwd() + "/release/osaka-2026-marathon-00000-02000.html",
      ).href,
    );
    await p.focus("#seek");
    await p.keyboard.press("End");
    await p.waitForSelector("#done");
    await p.waitForTimeout(1400);
    console.log(await p.innerText("#done"));
  } finally {
    await browser.close();
  }
})();
