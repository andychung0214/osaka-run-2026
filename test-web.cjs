const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  { spawn } = require("node:child_process");
const server = http.createServer((req, res) => {
  const name = new URL(req.url, "http://localhost").pathname;
  if (name !== "/" && !/^\/images\/[\w-]+\.(jpg|webp)$/.test(name)) {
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
    for (const test of ["test.cjs", "test-navigation.cjs"]) {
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
