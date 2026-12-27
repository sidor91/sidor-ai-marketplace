import { chromium } from "@playwright/test";

const site = "http://localhost/sidor-ai-marketplace/uk/";

/** Checks the site with 500 artifacts that `tests/perf/build.ts` makes. Lighthouse emulates a mid-range phone. */
export default {
  ci: {
    collect: {
      staticDistDir: ".e2e/large",
      url: [site, `${site}plugins/everything-kit/`],
      numberOfRuns: 3,
      chromePath: chromium.executablePath(),
      settings: {
        onlyCategories: ["performance", "accessibility"],
        // Ubuntu in GitHub Actions does not let a downloaded browser make a sandbox. It opens only this site.
        chromeFlags: `--headless=new${process.env.CI ? " --no-sandbox" : ""}`,
      },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.95, aggregationMethod: "median" }],
        "categories:accessibility": ["error", { minScore: 0.95, aggregationMethod: "median" }],
      },
    },
  },
};
