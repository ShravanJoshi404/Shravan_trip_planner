// Test-only loader using the project's existing TypeScript dependency.
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
require.extensions[".ts"] = (module, filename) => {
  const output = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    fileName: filename,
  }).outputText.replace(/require\(["']@\/([^"']+)["']\)/g,
    (_, name) => "require(" + JSON.stringify(path.join(root, name)) + ")");
  module._compile(output, filename);
};