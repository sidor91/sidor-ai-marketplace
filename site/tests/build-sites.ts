import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";

/** Every build writes this file, so it is put back for the dev server. */
const INDEX = "public/index.json";

/** Builds the site from each test marketplace into its own folder. Run it in `site/`. */
export function buildSites(sites: { fixture: string; outDir: string }[]): void {
  const before = existsSync(INDEX) ? readFileSync(INDEX) : undefined;
  try {
    for (const { fixture, outDir } of sites) {
      execFileSync("npm", ["run", "build", "--", "--outDir", outDir], {
        env: { ...process.env, CATALOG_ROOT: fixture },
        stdio: "inherit",
      });
    }
  } finally {
    if (before) writeFileSync(INDEX, before);
    else rmSync(INDEX, { force: true });
  }
}
