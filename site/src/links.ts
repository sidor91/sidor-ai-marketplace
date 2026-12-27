import { BASE_PATH } from "./config.ts";
import type { Artifact } from "./indexer/types.ts";

type Component = Pick<Artifact, "id" | "type" | "plugin">;

/** The search page, with filters if there are any. */
export function searchHref(lang: string, filters: Record<string, string> = {}): string {
  const query = new URLSearchParams(filters);
  return `${BASE_PATH}${lang}/${query.size > 0 ? `?${query}` : ""}`;
}

export function pluginHref(lang: string, plugin: string): string {
  return `${BASE_PATH}${lang}/plugins/${encodeURIComponent(plugin)}/`;
}

/** The page of the bundle: the user's own one, or another one if its query string is added. */
export function bundleHref(lang: string): string {
  return `${BASE_PATH}${lang}/bundle/`;
}

/** The page of a plugin; for a component, its place on the page of its plugin. */
export function artifactHref(lang: string, artifact: Component): string {
  const page = pluginHref(lang, artifact.plugin);
  return artifact.type === "plugin" ? page : `${page}#${componentAnchor(artifact)}`;
}

/**
 * The HTML id of a component on the page of its plugin: `skill-code-review`, `agent-team/security`.
 * Slashes stay, so `team/security` and `team-security` do not get the same id. A slug may have
 * spaces, which an HTML id may not.
 */
export function componentAnchor({ id, type, plugin }: Component): string {
  return `${type}-${encodeURI(id.slice(`${plugin}/${type}/`.length))}`;
}

/** A copy of an image from the README of a plugin. */
export function readmeImageHref(name: string): string {
  return `${BASE_PATH}readme-images/${name}`;
}

/** A file or a directory on GitHub, as it was in the given commit. */
export function codeUrl(repo: string, commit: string, kind: "blob" | "tree", path: string): string {
  return `https://github.com/${repo}/${kind}/${commit}/${path.split("/").map(encodeURIComponent).join("/")}`;
}
