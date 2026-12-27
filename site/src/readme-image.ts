import { readFileSync } from "node:fs";
import type { APIRoute, GetStaticPaths } from "astro";
import { readPluginReadmes } from "./catalog.ts";

/**
 * Copies the images that plugin READMEs show, so the page takes them from this site.
 * astro.config.mjs makes a route of it for every image format.
 */
export const getStaticPaths = (({ routePattern }) => {
  const extension = routePattern.slice(routePattern.lastIndexOf("."));
  const images = [...readPluginReadmes().values()].flatMap((readme) => readme.images);
  const files = new Map(images.filter(({ name }) => name.endsWith(extension)).map(({ name, file }) => [name, file]));
  return [...files].map(([name, file]) => ({ params: { name: name.slice(0, -extension.length) }, props: { file } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ file: string }> = ({ props }) => new Response(readFileSync(props.file));
