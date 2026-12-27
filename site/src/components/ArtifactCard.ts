import type { Messages } from "../i18n/index.ts";
import type { Artifact } from "../indexer/types.ts";
import type { Hit } from "../search/engine.ts";
import { type Fragment, findSnippet } from "../search/snippet.ts";
import { h, icon } from "./dom.ts";

/** An external plugin has no files here, so the index points at its marketplace entry. */
const MARKETPLACE_PATH = ".claude-plugin/marketplace.json";

export function artifactCard({ artifact, terms }: Hit, lang: string, messages: Messages): HTMLElement {
  const { type, name, plugin, category, description, path } = artifact;
  const translated = lang === "uk" && description.uk !== undefined;
  const snippet = snippetOf(artifact, terms, translated);

  return h(
    "article",
    { class: "card", "data-id": artifact.id },
    h(
      "div",
      { class: "card-main" },
      h(
        "p",
        { class: "card-meta" },
        h("span", { class: "card-type" }, icon(type, 18), messages.types[type]),
        category === undefined ? undefined : h("span", { class: "muted" }, `${messages.card.category}: ${category}`),
      ),
      h("h3", {}, name),
      h("p", { lang: translated ? "uk" : "en" }, translated ? (description.uk as string) : description.en),
      snippet && h("p", { class: "card-snippet", lang: snippet.lang }, ...snippet.fragments.map(fragment)),
      path === MARKETPLACE_PATH
        ? h("p", { class: "card-external" }, icon("external", 18), h("span", {}, messages.card.external))
        : undefined,
    ),
    type === "plugin" ? undefined : h("p", { class: "card-plugin" }, ...fromPlugin(messages.card.fromPlugin, plugin)),
  );
}

/** Where the words matched: in the file or in the description that the card does not show. */
function snippetOf({ body, description }: Artifact, terms: string[], translated: boolean): { fragments: Fragment[]; lang: string } | undefined {
  const sources = [
    { text: body, lang: "en" },
    translated ? { text: description.en, lang: "en" } : { text: description.uk ?? "", lang: "uk" },
  ];
  for (const { text, lang } of sources) {
    const fragments = findSnippet(text, terms);
    if (fragments.length > 0) return { fragments, lang };
  }
  return undefined;
}

function fragment({ text, match }: Fragment): Node {
  return match ? h("mark", {}, text) : document.createTextNode(text);
}

function fromPlugin(message: string, plugin: string): (Node | string)[] {
  const [before = "", after = ""] = message.split("{plugin}");
  return [before, h("strong", {}, plugin), after];
}
