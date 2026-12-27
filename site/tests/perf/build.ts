import { rmSync } from "node:fs";
import { BASE_PATH } from "../../src/config.ts";
import { buildSites } from "../build-sites.ts";
import { largeMarket } from "../fixtures/large-market.ts";
import { writeFiles } from "../helpers/market.ts";

const MARKET = ".e2e/large-market";

rmSync(MARKET, { recursive: true, force: true });
writeFiles(MARKET, largeMarket());
// The same path as on GitHub Pages, because Lighthouse CI serves the folder from its root.
buildSites([{ fixture: MARKET, outDir: `.e2e/large${BASE_PATH}` }]);
