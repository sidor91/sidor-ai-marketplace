import { BASE_PATH } from "../../src/config.ts";

const site = (fixture: string, port: number) => ({
  fixture: `tests/fixtures/${fixture}`,
  outDir: `.e2e/${fixture}`,
  port,
  url: `http://localhost:${port}${BASE_PATH}`,
});

/** The sites that the tests open: each is built from its own test marketplace. */
export const SITES = {
  full: site("full", 4331),
  empty: site("empty", 4332),
  manyFilters: site("many-filters", 4333),
  hostile: site("hostile", 4334),
  dependencies: site("dependencies", 4335),
};
