import esbuild from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const globalsPath = path.join(root, "app/globals.css");
const globals = fs.readFileSync(globalsPath, "utf8");
const start = globals.indexOf(":root,");
const end = globals.indexOf("@theme");
if (start < 0 || end <= start) {
  throw new Error("Could not find theme tokens in app/globals.css");
}

const tokens = globals.slice(start, end).trim();
const tokensPath = path.join(root, "lib/html-export/theme-tokens.generated.ts");
fs.writeFileSync(
  tokensPath,
  `// Generated from app/globals.css by scripts/bundle-html-export.mjs. Do not edit.\nexport const THEME_TOKEN_CSS = ${JSON.stringify(tokens)};\n`,
);

const result = await esbuild.build({
  absWorkingDir: root,
  entryPoints: [path.join(root, "lib/html-export/runtime.ts")],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
  minify: true,
  legalComments: "none",
  write: false,
  banner: {
    js: "/* Worklogger offline export. Filter logic is bundled from the app. */",
  },
  plugins: [
    {
      name: "at-alias",
      setup(build) {
        build.onResolve({ filter: /^@\// }, (args) => {
          const base = path.join(root, args.path.slice(2));
          const candidates = [
            base,
            `${base}.ts`,
            `${base}.tsx`,
            `${base}.js`,
            path.join(base, "index.ts"),
          ];
          const file = candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
          if (!file) return { errors: [{ text: `Cannot resolve ${args.path}` }] };
          return { path: file };
        });
      },
    },
  ],
});

const code = result.outputFiles[0]?.text ?? "";
if (code.length < 100) {
  throw new Error("HTML export runtime bundle was empty");
}

const bundlePath = path.join(root, "lib/html-export/runtime.bundle.ts");
fs.writeFileSync(
  bundlePath,
  `// Generated from lib/html-export/runtime.ts by scripts/bundle-html-export.mjs. Do not edit.\nexport const HTML_EXPORT_RUNTIME = ${JSON.stringify(code)};\n`,
);
