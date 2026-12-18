import { readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextPackage = require.resolve("next/package.json");
const nextEnvironment = new URL("./dist/server/node-environment.js", `file:///${nextPackage.replaceAll("\\", "/")}`);
const loggerImport = 'require("./node-environment-extensions/console-file");';
const patchedImport = "// Removed for Cloudflare Workers: the development file logger uses CommonJS require.";

const source = await readFile(nextEnvironment, "utf8");

if (source.includes(patchedImport)) {
  console.log("Next.js Worker compatibility patch already applied.");
} else if (source.includes(loggerImport)) {
  await writeFile(nextEnvironment, source.replace(loggerImport, patchedImport));
  console.log("Removed Next.js development file logger from the Worker build.");
} else {
  throw new Error("Next.js node environment layout changed; review the Worker compatibility patch.");
}
