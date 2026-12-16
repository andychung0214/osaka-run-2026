const fs = require("fs"),
  read = (f) => fs.readFileSync(f, "utf8");
const code = require("esbuild").buildSync({
  entryPoints: ["main.js"],
  loader: { ".html": "text" },
  bundle: true,
  minify: true,
  write: false,
  define: { ngDevMode: "false" },
}).outputFiles[0].text;
fs.mkdirSync("docs", { recursive: true });
fs.writeFileSync(
  "docs/index.html",
  read("index.html")
    .replace("STYLE", () => read("style.css"))
    .replace("CODE", () => code.replace(/<\/script/gi, "<\\/script")),
);
