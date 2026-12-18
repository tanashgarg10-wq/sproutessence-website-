import { copyFile, mkdir, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";

const require = createRequire(import.meta.url);
const wranglerBin = resolve(dirname(require.resolve("wrangler/package.json")), "bin/wrangler.js");
const outputDirectory = resolve("work/sites-worker-bundle");
const workerOutput = resolve(".open-next/worker.js");

// OpenNext copies dotenv values into this generated module by default. Runtime
// secrets must come only from Sites/Worker bindings, never a deployment artifact.
await writeFile(resolve(".open-next/cloudflare/next-env.mjs"), ["production", "development", "test"].map(mode => `export const ${mode} = {};`).join("\n") + "\n");

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });

const result = spawnSync(
  process.execPath,
  [wranglerBin, "deploy", "--dry-run", "--outdir", outputDirectory, "--config", "wrangler.jsonc"],
  { stdio: "inherit" },
);

if (result.status !== 0) {
  throw new Error(`Wrangler failed to produce the final Sites Worker bundle (exit ${result.status}).`);
}

await copyFile(resolve(outputDirectory, "worker.js"), workerOutput);
await rm(outputDirectory, { recursive: true, force: true });
console.log("Final Wrangler-compatible Worker saved in .open-next/worker.js.");
