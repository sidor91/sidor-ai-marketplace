import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { SITES } from "./sites.ts";

/** Every build writes this file, so it is put back for the dev server. */
const INDEX = "public/index.json";
const before = existsSync(INDEX) ? readFileSync(INDEX) : undefined;

try {
  for (const { fixture, outDir } of Object.values(SITES)) {
    execFileSync("npm", ["run", "build", "--", "--outDir", outDir], {
      env: { ...process.env, CATALOG_ROOT: fixture },
      stdio: "inherit",
    });
  }
} finally {
  if (before) writeFileSync(INDEX, before);
  else rmSync(INDEX, { force: true });
}
