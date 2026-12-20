const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  { spawn } = require("node:child_process");
const server = http.createServer((req, res) => {
  const name = new URL(req.url, "http://localhost").pathname;
  if (
    name !== "/" &&
    !/^\/images\/[\w-]+(?:\.\d+-[A-Z0-9]+)?\.(jpg|webp)$/.test(name)
  ) {
    res.writeHead(404).end();
    return;
  }
  const file = path.join("docs", name === "/" ? "index.html" : name);
  if (!fs.existsSync(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, {
    "Content-Type":
      name === "/"
        ? "text/html; charset=utf-8"
        : name.endsWith(".webp")
          ? "image/webp"
          : "image/jpeg",
  });
  fs.createReadStream(file).pipe(res);
});
server.listen(0, "127.0.0.1", async () => {
  const url = "http://127.0.0.1:" + server.address().port + "/";
  try {
    const files = fs
      .readdirSync("docs/images")
      .filter((x) => /^(osaka|OSK_).+jpg$/.test(x));
    require("node:assert").equal(files.length, 99);
    const html = fs.readFileSync("docs/index.html", "utf8");
    for (let i = 0; i < files.length; i++) {
      const compressed = files[i].replace(/\.jpg$/, ".webp");
      if (html.includes("images/" + compressed)) files[i] = compressed;
      require("node:assert")(html.includes("images/" + files[i]));
    }
    const newFiles = fs
      .readdirSync("docs/images")
      .filter((n) => /^(roof\d-|main-hall-)/.test(n));
    require("node:assert").equal(newFiles.length, 9);
    const far = fs
      .readdirSync("docs/images")
      .filter((x) => x.startsWith("far-"));
    require("node:assert").equal(far.length, 10);
    for (const n of far) require("node:assert")(html.includes("images/" + n));
    const walls = fs
      .readdirSync("docs/images")
      .filter((n) => n.endsWith("-wall.webp"));
    require("node:assert").equal(walls.length, 24);
    for (const n of walls) require("node:assert")(html.includes("images/" + n));
    for (const name of [...files, ...newFiles, ...far, ...walls]) {
      const r = await fetch(url + "images/" + name, { method: "HEAD" });
      require("node:assert").equal(r.status, 200, name);
    }
    console.log("99 atlas files accessible");
    for (const test of [
      "test.cjs",
      "test-navigation.cjs",
      "test-mobile-photos.cjs",
    ]) {
      const status = await new Promise((resolve) =>
        spawn(process.execPath, [test, url], { stdio: "inherit" }).on(
          "exit",
          resolve,
        ),
      );
      if (status !== 0) {
        process.exitCode = 1;
        break;
      }
    }
  } finally {
    server.close();
  }
});
