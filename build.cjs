const fs = require("node:fs"),
  path = require("node:path"),
  esbuild = require("esbuild");
const read = (f) => fs.readFileSync(f, "utf8");
const splitPhotos = {
  name: "route-photos",
  setup(build) {
    build.onLoad({ filter: /[\\/](photos[\\/]\d+|near\d+)\.jpg$/ }, (args) => ({
      contents: fs.readFileSync(args.path),
      loader: "file",
    }));
  },
};
async function build(offline) {
  const dir = offline ? "work" : "docs";
  const result = await esbuild.build({
    entryPoints: ["main.js"],
    bundle: true,
    minify: true,
    write: false,
    loader: { ".html": "text", ".jpg": "dataurl" },
    plugins: offline ? [] : [splitPhotos],
    outdir: dir,
    assetNames: "images/[name]-[hash]",
    define: { ngDevMode: "false" },
  });
  fs.mkdirSync(dir, { recursive: true });
  for (const file of result.outputFiles) {
    if (file.path.endsWith(".js")) {
      const html = read("index.html")
        .replace(
          "<script>",
          () =>
            "<template>" + read("LICENSE-webxr.txt") + "</template><script>",
        )
        .replace("STYLE", () => read("style.css"))
        .replace("CODE", () => file.text.replace(/<\/script/gi, "<\\/script"));
      fs.writeFileSync(
        path.join(dir, offline ? "offline.html" : "index.html"),
        html,
      );
    } else {
      fs.mkdirSync(path.dirname(file.path), { recursive: true });
      fs.writeFileSync(file.path, file.contents);
    }
  }
}
build(false)
  .then(() => build(true))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
