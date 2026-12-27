import { posix } from "node:path";
import { parseMarkdown, type MarkdownFile } from "./frontmatter.ts";
import { toPlainText } from "./plain-text.ts";
import { withoutSecrets } from "./secrets.ts";
import { filesUnder, openPlugin, pluginPath, type PluginTree, type SourceFile } from "./source.ts";
import { IndexError, type Artifact, type ArtifactType, type JsonObject } from "./types.ts";
import { asList, expectObject, expectText, isObject, optionalText, parseJson } from "./values.ts";

const MANIFEST = ".claude-plugin/plugin.json";

/** The files of a plugin stored in this repository. */
export interface PluginSource {
  name: string;
  tree: PluginTree;
  /** Parsed plugin.json and its path in the repository. */
  manifest: JsonObject;
  manifestPath: string;
}

/** What every component of a plugin inherits from it. */
export interface PluginContext extends PluginSource {
  category?: string;
  tags: string[];
}

/** A skill, a command or an agent. */
export interface MarkdownComponent {
  type: "skill" | "command" | "agent";
  slug: string;
  name: string;
  file: MarkdownFile;
  /** `allowedTools` of a command that is declared in plugin.json. */
  allowedTools?: unknown;
}

export function readPluginSource(root: string, name: string, dir: string): PluginSource {
  const tree = openPlugin(root, dir);
  const { path: manifestPath, text } = tree.read(MANIFEST);
  return { name, tree, manifest: parseJson(text, manifestPath), manifestPath };
}

export function readComponents(plugin: PluginContext): Artifact[] {
  return readMarkdownComponents(plugin).map(({ type, slug, name, file }) =>
    createArtifact(plugin, type, slug, {
      name,
      description: { en: expectText(file.data.description, file.path, "description") },
      body: withoutSecrets(toPlainText(file.content)),
      path: file.path,
    }),
  );
}

export function readMarkdownComponents(plugin: PluginSource): MarkdownComponent[] {
  return [...readSkills(plugin), ...readCommands(plugin), ...readAgents(plugin)];
}

export function createArtifact(
  plugin: PluginContext,
  type: ArtifactType,
  slug: string,
  fields: Pick<Artifact, "name" | "description" | "body" | "path">,
): Artifact {
  return {
    id: `${plugin.name}/${type}/${slug}`,
    type,
    plugin: plugin.name,
    keywords: [],
    tags: plugin.tags,
    category: plugin.category,
    ...fields,
  };
}

function readSkills(plugin: PluginSource): MarkdownComponent[] {
  const { tree, manifest, manifestPath } = plugin;
  const custom = asList(manifest.skills).map((v) => pluginPath(v, manifestPath, "skills"));
  const files = new Set<string>();

  for (const dir of ["skills", ...custom]) {
    const own = posix.join(dir, "SKILL.md");
    // "." names the skill in the plugin root; `skills/` is scanned anyway.
    const found = dir === "" ? [] : [...tree.files].filter((f) => isSkillIn(f, dir));
    if (dir !== "skills" && tree.files.has(own)) found.push(own);
    if (found.length === 0 && dir !== "skills") {
      throw new IndexError(manifestPath, `skills: no SKILL.md in "./${dir}"`);
    }
    found.forEach((f) => files.add(f));
  }
  // Without any other skill Claude Code loads a SKILL.md from the plugin root.
  if (files.size === 0 && tree.files.has("SKILL.md")) files.add("SKILL.md");

  return [...files].sort().map((file) => {
    const slug = file === "SKILL.md" ? plugin.name : posix.basename(posix.dirname(file));
    const markdown = parseMarkdown(tree.read(file));
    return fromMarkdown("skill", slug, markdown, markdown.data.name ?? slug);
  });
}

function isSkillIn(file: string, dir: string): boolean {
  return posix.basename(file) === "SKILL.md" && posix.dirname(posix.dirname(file)) === dir;
}

function readAgents(plugin: PluginSource): MarkdownComponent[] {
  const { tree, manifest, manifestPath } = plugin;
  const listed = manifest.agents === undefined ? undefined : asList(manifest.agents);
  const files =
    listed?.map((value) => {
      const file = pluginPath(value, manifestPath, "agents");
      if (!file.endsWith(".md")) {
        throw new IndexError(manifestPath, `agents: "./${file}" must be a .md file`);
      }
      return { file, slug: posix.basename(file, ".md") };
    }) ?? filesUnder(tree, "agents", ".md").map((file) => ({ file, slug: slugIn("agents", file) }));

  return files.map(({ file, slug }) => {
    const markdown = parseMarkdown(tree.read(file));
    const own = expectText(markdown.data.name ?? posix.basename(slug), markdown.path, "name");
    return fromMarkdown("agent", slug, markdown, scoped(slug, own));
  });
}

function readCommands(plugin: PluginSource): MarkdownComponent[] {
  const { tree, manifest, manifestPath } = plugin;
  if (isObject(manifest.commands)) return readCommandMap(plugin, manifest.commands);

  const roots =
    manifest.commands === undefined
      ? ["commands"]
      : asList(manifest.commands).map((v) => pluginPath(v, manifestPath, "commands"));

  return roots.flatMap((root) => {
    const single = root.endsWith(".md");
    const files = single ? [root] : filesUnder(tree, root, ".md");
    if (files.length === 0 && manifest.commands !== undefined) {
      throw new IndexError(manifestPath, `commands: no .md files in "./${root}"`);
    }
    return files.map((file) => {
      const slug = single ? posix.basename(file, ".md") : slugIn(root, file);
      return fromMarkdown("command", slug, parseMarkdown(tree.read(file)), slug.replaceAll("/", ":"));
    });
  });
}

/** `commands` as a map from a command name to its file or inline content. */
function readCommandMap(plugin: PluginSource, commands: JsonObject): MarkdownComponent[] {
  const { tree, manifestPath } = plugin;
  return Object.entries(commands).map(([name, value]) => {
    const field = `commands.${name}`;
    const entry = expectObject(value, manifestPath, field);
    if ((entry.source === undefined) === (entry.content === undefined)) {
      throw new IndexError(manifestPath, `${field} needs either source or content`);
    }
    const file: SourceFile =
      entry.source === undefined
        ? { path: manifestPath, text: String(entry.content) }
        : tree.read(pluginPath(entry.source, manifestPath, `${field}.source`));
    const markdown = parseMarkdown(file);
    const description = optionalText(entry.description, manifestPath, `${field}.description`);
    if (description !== undefined) markdown.data = { ...markdown.data, description };
    return { ...fromMarkdown("command", name, markdown, name), allowedTools: entry.allowedTools };
  });
}

function fromMarkdown(
  type: MarkdownComponent["type"],
  slug: string,
  file: MarkdownFile,
  name: unknown,
): MarkdownComponent {
  return { type, slug, name: expectText(name, file.path, "name"), file };
}

function slugIn(root: string, file: string): string {
  return posix.relative(root, file).replace(/\.md$/, "");
}

function scoped(slug: string, name: string): string {
  const dir = posix.dirname(slug);
  return dir === "." ? name : `${dir.replaceAll("/", ":")}:${name}`;
}
