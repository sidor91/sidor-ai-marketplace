import matter from "gray-matter";
import type { SourceFile } from "./source.ts";
import { IndexError, type JsonObject } from "./types.ts";
import { expectObject } from "./values.ts";

export interface MarkdownFile {
  path: string;
  data: JsonObject;
  content: string;
}

const refuse = (): never => {
  throw new Error("only YAML frontmatter is supported");
};

// gray-matter evaluates `---js` frontmatter by default. Plugin files are data
// and must never run during indexing, so every engine except YAML is refused.
const engines = {
  javascript: refuse,
  js: refuse,
  coffee: refuse,
  json: refuse,
  toml: refuse,
};

export function parseMarkdown(file: SourceFile): MarkdownFile {
  if (/^---/.test(file.text) && !/\n---[ \t]*(\r?\n|$)/.test(file.text)) {
    throw new IndexError(file.path, "invalid frontmatter: the closing --- is missing");
  }
  try {
    const { data, content } = matter(file.text, { engines });
    return { path: file.path, data: expectObject(data, file.path, "frontmatter"), content };
  } catch (error) {
    if (error instanceof IndexError) throw error;
    const reason = (error as Error).message.split("\n")[0];
    throw new IndexError(file.path, `invalid frontmatter: ${reason} (quote values that contain ": ")`);
  }
}
