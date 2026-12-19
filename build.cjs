const sharp = require("sharp");
const fs = require("node:fs"),
  path = require("node:path"),
  esbuild = require("esbuild");
const read = (f) => fs.readFileSync(f, "utf8");
const splitPhotos = {
  name: "route-photos",
  setup(build) {
    build.onLoad({ filter: /\.webp$/ }, (args) => ({
      contents: fs.readFileSync(args.path),
      loader: "file",
    }));
    build.onLoad({ filter: /[\\/]atlas[\\/].+\.jpg$/ }, (args) => ({
      contents: fs.readFileSync(args.path),
      loader: "file",
    }));

    build.onLoad(
      { filter: /[\\/](photos[\\/]\d+|near\d+|main-hall)\.jpg$/ },
      (args) => ({
        contents: fs.readFileSync(args.path),
        loader: "file",
      }),
    );
  },
};
async function build(offline) {
  const dir = offline ? "work" : "docs";
  const result = await esbuild.build({
    entryPoints: ["main.js"],
    bundle: true,
    minify: true,
    write: false,
    loader: { ".html": "text", ".jpg": "dataurl", ".webp": "dataurl" },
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
      if (path.basename(file.path).startsWith("main-hall-"))
        await sharp(file.contents)
          .resize({ width: 2560, withoutEnlargement: true })
          .webp({ quality: 91 })
          .toFile(file.path.replace(/\.jpg$/, ".webp"));
      else if (
        file.path.endsWith(".jpg") &&
        /^(near)?\d+-/.test(path.basename(file.path))
      )
        await sharp(file.contents)
          .resize({
            width: 1440,
            height: 1440,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 85 })
          .toFile(file.path.replace(/\.jpg$/, ".webp"));
    }
  }
}
build(false)
  .then(() => build(true))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
