import { MAX_BODY_LENGTH } from "./types.ts";

/** Reduces Markdown to searchable text. The result is not safe to use as HTML. */
export function toPlainText(markdown: string): string {
  const text = markdown
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/^[ \t]*(```|~~~).*$/gm, " ")
    .replace(/<\/?[a-zA-Z][^<>]*>/g, " ")
    .replace(/!?\[([^[\]]*)\]\([^()]*\)/g, "$1")
    .replace(/^[ \t]*(#{1,6}|>|[-*+]|\d+\.)[ \t]+/gm, "")
    .replace(/^[ \t|:-]+$/gm, " ")
    .replace(/[*`]+/g, "")
    .replace(/\|/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [...text.slice(0, MAX_BODY_LENGTH * 2)].slice(0, MAX_BODY_LENGTH).join("");
}
