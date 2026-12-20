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
  // Preserve original pixel dimensions. Only switch formats on a byte saving.
  const redirects = new Map(),
    previews = {};
  if (!offline) {
    const textures = result.outputFiles.filter((f) =>
      /^(osaka|OSK_).*\.jpg$/.test(path.basename(f.path)),
    );
    for (let i = 0; i < textures.length; i += 5)
      await Promise.all(
        textures.slice(i, i + 5).map(async (f) => {
          const webp = await sharp(f.contents)
            .webp({ quality: 91, effort: 4 })
            .toBuffer();
          const { width, height } = await sharp(f.contents).metadata();
          if (Math.max(width, height) > 1024) {
            const small = await sharp(f.contents)
              .resize({ width: 1024, height: 1024, fit: "inside" })
              .webp({ quality: 85 })
              .toBuffer();
            if (small.length < 0.8 * Math.min(f.contents.length, webp.length)) {
              const base = path.basename(f.path, ".jpg"),
                preview = "far-" + base + ".webp";
              fs.mkdirSync(path.dirname(f.path), { recursive: true });
              fs.writeFileSync(path.join(path.dirname(f.path), preview), small);
              previews[
                "images/" +
                  base +
                  (webp.length < f.contents.length ? ".webp" : ".jpg")
              ] = "images/" + preview;
            }
          }
          if (webp.length >= f.contents.length) return;
          const name = f.path.replace(/\.jpg$/, ".webp");
          fs.mkdirSync(path.dirname(name), { recursive: true });
          fs.writeFileSync(name, webp);
          redirects.set(path.basename(f.path), path.basename(name));
        }),
      );
  }
  // Extract only the photographed portions needed by the 3D meshes.
  // Keep the uncropped versions available to the image viewer.
  const crops = {};
  const files = result.outputFiles
    .slice()
    .sort(
      (a, b) => Number(a.path.endsWith(".js")) - Number(b.path.endsWith(".js")),
    );
  for (const file of files) {
    if (file.path.endsWith(".js")) {
      let js = file.text.replace('"__DISTANT_ATLAS__"', () =>
        JSON.stringify(JSON.stringify(previews)),
      );
      js = js.replace('"__PHOTO_CROPS__"', () =>
        JSON.stringify(JSON.stringify(crops)),
      );
      for (const [from, to] of redirects) js = js.replaceAll(from, to);
      const first = result.outputFiles.find((f) =>
        /^0-.*\.jpg$/.test(path.basename(f.path)),
      );
      const preload =
        offline || !first
          ? ""
          : ["", "mobile-"]
              .map(
                (prefix) =>
                  '<link rel="preload" as="image" crossorigin="anonymous" href="' +
                  crops[
                    "images/" +
                      prefix +
                      path.basename(first.path, ".jpg") +
                      ".webp"
                  ].url +
                  '" media="(' +
                  (prefix ? "max-width:760px" : "min-width:761px") +
                  ')">',
              )
              .join("");
      const html = read("index.html")
        .replace("<head>", "<head>" + preload)
        .replace(
          "<script>",
          () =>
            "<template>" + read("LICENSE-webxr.txt") + "</template><script>",
        )
        .replace("STYLE", () => read("style.css"))
        .replace("CODE", () => js.replace(/<\/script/gi, "<\\/script"));
      fs.writeFileSync(
        path.join(dir, offline ? "offline.html" : "index.html"),
        html,
      );
    } else {
      fs.mkdirSync(path.dirname(file.path), { recursive: true });
      fs.writeFileSync(file.path, file.contents);
      if (/^(main-hall|(?:near)?\d+)-.*\.jpg$/.test(path.basename(file.path))) {
        await sharp(file.contents)
          .resize({
            width: 800,
            height: 800,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 84 })
          .toFile(
            path.join(
              path.dirname(file.path),
              "mobile-" + path.basename(file.path, ".jpg") + ".webp",
            ),
          );
      }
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
      const match = /^(near)?([0-9]+)-.*[.]jpg$/.exec(path.basename(file.path));
      if (match) {
        const id = Number(match[2]),
          row = match[1]
            ? require("./nearby.json")[id]
            : require("./photos.json").find((r) => r.id === id);
        if (!row?.edges) continue;
        const points = [row, ...(row.adjacent ?? [])].flatMap((r) =>
          r.edges.flatMap((e) => e[1]),
        );
        for (const prefix of ["", "mobile-"]) {
          const name = prefix + path.basename(file.path, ".jpg"),
            src = path.join(dir, "images", name + ".webp");
          const { width, height } = await sharp(src).metadata();
          const bounds = [width, height].map((size, k) => {
            const coords = points
              .filter((_, i) => i % 2 === k)
              .map((n) => (n * size) / row.size[k]);
            return [
              Math.max(0, Math.floor(Math.min(...coords)) - 4),
              Math.min(size, Math.ceil(Math.max(...coords)) + 4),
            ];
          });
          const [[l, r], [t, b]] = bounds;
          const url = "images/" + name + "-wall.webp";
          await sharp(file.contents)
            .resize(width, height, { fit: "fill" })
            .extract({ left: l, top: t, width: r - l, height: b - t })
            .webp({ quality: prefix ? 84 : 85 })
            .toFile(path.join(dir, url));
          crops["images/" + name + ".webp"] = {
            url,
            x: l / width,
            y: t / height,
            w: (r - l) / width,
            h: (b - t) / height,
          };
        }
      }
    }
  }
}
build(false)
  .then(() => build(true))
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
