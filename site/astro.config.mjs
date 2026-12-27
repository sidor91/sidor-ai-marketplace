import { defineConfig } from "astro/config";
import { BASE_PATH, README_IMAGES, SITE_ORIGIN } from "./src/config.ts";

export default defineConfig({
  site: SITE_ORIGIN,
  base: BASE_PATH,
  output: "static",
  trailingSlash: "always",
  integrations: [
    {
      name: "readme-images",
      hooks: {
        "astro:config:setup": ({ injectRoute }) => {
          // The extension has to be in the pattern: otherwise Astro wants a slash after the file name.
          for (const extension of README_IMAGES) {
            injectRoute({ pattern: `/readme-images/[name]${extension}`, entrypoint: "./src/readme-image.ts" });
          }
        },
      },
    },
  ],
});
