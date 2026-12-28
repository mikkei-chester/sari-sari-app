// Lets Node run Sarry's own TypeScript files in the tests, on the PC, with no
// extra library: `npm test`. Two things the app's bundler (Metro) normally does:
//   1. "@/db" means "src/db.ts"
//   2. TypeScript is turned into plain JavaScript
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const src = new URL("../src/", import.meta.url);

registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("@/")) {
      for (const ending of [".ts", ".tsx", "/index.ts"]) {
        const url = new URL(name.slice(2) + ending, src);
        if (existsSync(fileURLToPath(url))) {
          return { url: url.href, shortCircuit: true };
        }
      }
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (url.startsWith("file:") && /\.tsx?$/.test(url)) {
      const code = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
        compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
      });
      return { format: "module", source: code.outputText, shortCircuit: true };
    }
    return next(url, context);
  },
});
