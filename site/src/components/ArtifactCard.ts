import { fill, localize, type Messages } from "../i18n/index.ts";
import type { Artifact } from "../indexer/types.ts";
import { artifactHref, pluginHref } from "../links.ts";
import type { Hit } from "../search/engine.ts";
import { type Fragment, findSnippet } from "../search/snippet.ts";
import { bundleButton } from "./BundleButton.ts";
import { button, h, icon } from "./dom.ts";

/** An external plugin has no files here, so the index points at its marketplace entry. */
const MARKETPLACE_PATH = ".claude-plugin/marketplace.json";

export function artifactCard(
  { artifact, terms }: Hit,
  lang: string,
  messages: Messages,
  onInstall: (artifact: Artifact) => void,
): HTMLElement {
  const { type, name, plugin, category, description, path } = artifact;
  const shown = localize(description, lang);
  const snippet = snippetOf(artifact, terms, shown.lang === "uk");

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
      h("h3", {}, h("a", { class: "link", href: artifactHref(lang, artifact) }, name)),
      h("p", { lang: shown.lang }, shown.text),
      snippet && h("p", { class: "card-snippet", lang: snippet.lang }, ...snippet.fragments.map(fragment)),
      path === MARKETPLACE_PATH
        ? h("p", { class: "card-external" }, icon("external", 18), h("span", {}, messages.card.external))
        : undefined,
    ),
    h(
      "div",
      { class: "card-plugin" },
      type === "plugin"
        ? undefined
        : h("p", {}, ...fromPlugin(messages.card.fromPlugin, plugin, pluginHref(lang, plugin))),
      h(
        "div",
        { class: "card-actions" },
        // Only a whole plugin can be installed, so the button of a component names its plugin too.
        button("btn btn-main", () => onInstall(artifact), fill(messages.install.title, { plugin })),
        bundleButton(plugin, messages),
      ),
    ),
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

function fromPlugin(message: string, plugin: string, href: string): (Node | string)[] {
  const [before = "", after = ""] = message.split("{plugin}");
  return [before, h("a", { class: "link", href }, plugin), after];
}
