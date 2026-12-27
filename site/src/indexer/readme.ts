import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join, posix } from "node:path";
import { sanitize, type Schema } from "hast-util-sanitize";
import { type HastNode, hastToHtml, markdownToHast } from "satteri";
import { README_IMAGES } from "../config.ts";
import { codeUrl, readmeImageHref } from "../links.ts";
import { readMarketplace } from "./marketplace.ts";
import { openPlugin, type PluginTree } from "./source.ts";
import { IndexError } from "./types.ts";

type Element = Extract<HastNode, { type: "element" }>;
type Parent = Extract<HastNode, { children: unknown[] }>;

export interface Readme {
  /** Safe to put into the page as HTML. */
  html: string;
  /** Images that the HTML shows: the name on the site and the file to copy. */
  images: ReadmeImage[];
}

export interface ReadmeImage {
  name: string;
  file: string;
}

export interface ReadmeOptions {
  repo: string;
  commit: string;
}

/** The HTML id of the README section, and of its heading. */
export const README_ID = "readme";
export const README_TITLE_ID = "title-readme";
/** Added to every id of a README, so it is never the id of something else on the page. */
const ID_PREFIX = "readme-";
/** The page has the plugin name as h1 and the title of the section as h2. */
const FIRST_LEVEL = 3;

const LINK_PROTOCOLS = ["http", "https", "mailto"];

const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"];
const ALIGNED = ["align", "left", "center", "right"] as const;

/** Everything that a README may have. The rest is removed: an unknown element leaves its text. */
const SCHEMA: Schema = {
  tagNames: [
    ...HEADINGS,
    "a", "abbr", "b", "blockquote", "br", "code", "dd", "del", "details", "div", "dl", "dt", "em", "hr", "i", "img",
    "ins", "kbd", "li", "mark", "ol", "p", "pre", "q", "s", "samp", "section", "small", "span", "strong", "sub",
    "summary", "sup", "table", "tbody", "td", "tfoot", "th", "thead", "tr", "u", "ul", "var",
  ],
  attributes: {
    "*": ["id", "title"],
    ...Object.fromEntries([...HEADINGS, "div", "p"].map((name) => [name, [[...ALIGNED]]])),
    a: ["ariaLabel", "href", "name"],
    details: ["open"],
    img: ["alt", "height", "src", "width"],
    li: ["value"],
    ol: ["start"],
    td: [[...ALIGNED], "colSpan", "rowSpan"],
    th: [[...ALIGNED], "colSpan", "rowSpan", "scope"],
  },
  /** Removed together with their content. */
  strip: [
    "applet", "audio", "button", "canvas", "datalist", "embed", "iframe", "math", "noembed", "noframes", "noscript",
    "object", "plaintext", "script", "select", "style", "svg", "template", "textarea", "title", "video", "xmp",
  ],
  protocols: { href: LINK_PROTOCOLS },
  clobber: ["id", "name"],
  clobberPrefix: ID_PREFIX,
  required: {},
};

/** READMEs of the plugins that have one, by the name of the plugin. */
export function readReadmes(root: string, options: ReadmeOptions): Map<string, Readme> {
  const readmes = new Map<string, Readme>();
  for (const { name, dir } of readMarketplace(root).plugins) {
    if (dir === undefined) continue;
    const readme = readReadme(root, openPlugin(root, dir), name, options);
    if (readme) readmes.set(name, readme);
  }
  return readmes;
}

function readReadme(root: string, plugin: PluginTree, name: string, options: ReadmeOptions): Readme | undefined {
  if (!plugin.files.has("README.md")) return undefined;
  const { path, text } = plugin.read("README.md");

  const tree = parse(text);
  const hasTitle = removeTitle(tree, name);
  const elements = elementsOf(tree);
  const ids = nameHeadings(elements);
  // Links to the title lead to the section that has it now.
  if (hasTitle && !ids.has(slugOf(name))) ids.set(slugOf(name), README_ID);

  const images = new Map<string, ReadmeImage>();
  for (const element of elements) {
    if (element.tagName === "a") setLink(element, linkTarget(element, ids, root, plugin.dir, options));
    if (element.tagName === "img") {
      const image = showImage(element, root, plugin, path);
      if (image) images.set(image.name, image);
    }
  }
  makeScrollable(elements);

  const html = hastToHtml(tree).trim();
  return html === "" ? undefined : { html, images: [...images.values()] };
}

function parse(markdown: string): Parent {
  const features = { rawHtml: true, gfm: { footnotes: { clobberPrefix: "" } } };
  const unsafe = markdownToHast(markdown, { features });
  for (const element of elementsOf(unsafe)) simplify(element);
  const tree = sanitize(unsafe, SCHEMA);
  // A tree with a single element comes back without its root.
  return tree.type === "root" ? tree : { type: "root", children: tree.type === "doctype" ? [] : [tree] };
}

/** Keeps the meaning of what the schema does not allow: column alignment and task list boxes. */
function simplify(element: Element): void {
  const { tagName, properties } = element;
  if (tagName === "td" || tagName === "th") {
    const align = /^text-align: (left|center|right)$/.exec(String(properties.style))?.[1];
    if (align !== undefined) properties.align = align;
  }
  if (tagName === "input" && properties.type === "checkbox") {
    element.tagName = "span";
    element.children = [{ type: "text", value: properties.checked ? "☑" : "☐" }];
    element.properties = {};
  }
}

/** A README usually starts with the name of the plugin, which is already the title of the page. */
function removeTitle(tree: Parent, plugin: string): boolean {
  const i = tree.children.findIndex((node) => node.type !== "text" || node.value.trim() !== "");
  const first = tree.children[i];
  if (first?.type !== "element" || first.tagName !== "h1" || slugOf(textOf(first)) !== slugOf(plugin)) return false;
  tree.children.splice(i, 1);
  return true;
}

/**
 * Puts the headings below the title of the section, without gaps between levels, and gives them ids.
 * Returns the ids of the page by the names that the README uses for them.
 */
function nameHeadings(elements: Element[]): Map<string, string> {
  const ids = new Map([["", README_ID], ["top", README_ID]]);
  const add = (id: string): void => void ids.set(id.slice(ID_PREFIX.length), id);

  const used = new Set<string>();
  for (const { tagName, properties } of elements) {
    const { id, name } = properties;
    if (typeof id === "string") {
      if (used.has(id)) delete properties.id;
      used.add(id);
      add(id);
    }
    if (tagName === "a" && typeof name === "string") add(name);
  }

  const parents: number[] = [];
  for (const element of elements) {
    const level = HEADINGS.indexOf(element.tagName);
    if (level < 0) continue;
    while (parents.length > 0 && (parents.at(-1) ?? 0) >= level) parents.pop();
    element.tagName = `h${Math.min(FIRST_LEVEL + parents.length, 6)}`;
    parents.push(level);

    const slug = slugOf(textOf(element));
    let id = `${ID_PREFIX}${slug}`;
    for (let i = 1; used.has(id); i++) id = `${ID_PREFIX}${slug}-${i}`;
    used.add(id);
    add(id);
    // An id from the README stays, and then its slug leads to it too.
    if (element.properties.id === undefined) element.properties.id = id;
    else ids.set(id.slice(ID_PREFIX.length), String(element.properties.id));
  }
  return ids;
}

/** The same anchors as on GitHub, so links inside a README work in both places. */
function slugOf(text: string): string {
  return text.trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "").replaceAll(" ", "-");
}

/** Undefined if the link leads nowhere: then only its text stays. */
function linkTarget(
  { properties }: Element,
  ids: Map<string, string>,
  root: string,
  dir: string,
  { repo, commit }: ReadmeOptions,
): string | undefined {
  if (typeof properties.href !== "string") return undefined;
  const href = properties.href.trim();
  if (href.startsWith("#")) {
    const name = decode(href.slice(1)) ?? "";
    const id = ids.get(name) ?? ids.get(name.toLowerCase());
    return id === undefined ? undefined : `#${encodeURIComponent(id)}`;
  }

  const address = href.startsWith("//") ? `https:${href}` : href;
  if (URL.canParse(address)) {
    const url = new URL(address);
    return LINK_PROTOCOLS.includes(url.protocol.slice(0, -1)) ? url.href : undefined;
  }

  const path = repositoryPath(href, dir);
  if (path === undefined || !existsSync(join(root, path))) return undefined;
  const kind = statSync(join(root, path)).isDirectory() ? "tree" : "blob";
  return codeUrl(repo, commit, kind, path) + (/#.+$/.exec(href)?.[0] ?? "");
}

function setLink({ properties }: Element, target: string | undefined): void {
  if (target !== undefined) {
    properties.href = target;
    return;
  }
  delete properties.href;
  delete properties.ariaLabel;
}

/** Reads a relative link as GitHub does. Undefined if it leaves the repository. */
function repositoryPath(href: string, dir: string): string | undefined {
  const target = decode(href.replace(/[?#].*$/s, ""));
  if (!target) return undefined;
  const path = posix.normalize(target.startsWith("/") ? `.${target}` : posix.join(dir, target)).replace(/\/$/, "");
  if (path === ".." || path.startsWith("../")) return undefined;
  return path === "." ? "" : path;
}

function decode(value: string): string | undefined {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
}

/**
 * An image must be a file of the plugin: the catalog shows it from its own address, so no other site
 * learns about the visitors. Returns the file that has to be copied to the site.
 */
function showImage(element: Element, root: string, plugin: PluginTree, readme: string): ReadmeImage | undefined {
  const { properties } = element;
  const src = String(properties.src ?? "").trim();
  const fail = (reason: string): never => {
    throw new IndexError(readme, `image "${src.length > 100 ? `${src.slice(0, 100)}…` : src}" ${reason}`);
  };

  if (URL.canParse(src) || src.startsWith("//")) {
    return fail(`is not a file of the plugin: put the image into ${plugin.dir}/ and use a relative path`);
  }
  const path = repositoryPath(src, plugin.dir);
  if (!path?.startsWith(`${plugin.dir}/`)) return fail(`is outside ${plugin.dir}/`);
  if (!plugin.files.has(path.slice(plugin.dir.length + 1))) return fail(`is not found: there is no file ${path}`);

  const file = join(root, path);
  const extension = extname(path).toLowerCase();
  properties.alt ??= basename(path);
  properties.loading = "lazy";
  if (extension === ".svg") {
    // Opened by its own address on the site, an SVG could run a script there. Inside <img> it cannot.
    properties.src = `data:image/svg+xml;base64,${readFileSync(file).toString("base64")}`;
    return undefined;
  }
  if (!README_IMAGES.includes(extension)) return fail(`must be one of ${[...README_IMAGES, ".svg"].join(", ")}`);
  const name = createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 16) + extension;
  properties.src = readmeImageHref(name);
  return { name, file };
}

/** Wide tables and code scroll by themselves, also from the keyboard. */
function makeScrollable(elements: Element[]): void {
  let heading = README_TITLE_ID;
  for (const element of elements) {
    if (HEADINGS.includes(element.tagName)) heading = String(element.properties.id);
    if (element.tagName === "pre") element.properties.tabIndex = 0;
    if (element.tagName === "table") {
      element.children = [{ ...element }];
      element.tagName = "div";
      element.properties = { className: ["readme-table"], role: "group", ariaLabelledBy: [heading], tabIndex: 0 };
    }
  }
}

function elementsOf(node: HastNode): Element[] {
  if (!("children" in node)) return [];
  const inner = node.children.flatMap(elementsOf);
  return node.type === "element" ? [node, ...inner] : inner;
}

function textOf(node: HastNode): string {
  if (node.type === "text") return node.value;
  return "children" in node ? node.children.map(textOf).join("") : "";
}
