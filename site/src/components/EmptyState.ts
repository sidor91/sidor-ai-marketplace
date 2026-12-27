import { REPO } from "../config.ts";
import { fill, type Messages } from "../i18n/index.ts";
import { issueUrl } from "../search/issue-url.ts";
import { button, h, icon } from "./dom.ts";

/** What the page shows when nothing is found. `filters` are the labels of those set by hand. */
export function emptyState(query: string, filters: string[], messages: Messages, onClear: () => void): HTMLElement {
  const text = messages.nothing;
  const asked = query.trim();
  const message = !asked ? text.filters : filters.length > 0 ? text.queryAndFilters : text.query;

  return h(
    "div",
    { class: "message" },
    h("p", {}, fill(message, { query: asked })),
    filters.length > 0 ? button("btn", onClear, messages.filters.clear) : undefined,
    h(
      "div",
      { class: "message-suggest" },
      h(
        "a",
        {
          class: "btn btn-main",
          href: issueUrl(REPO, asked, filters, messages.issue),
          target: "_blank",
          rel: "noopener noreferrer",
          "aria-describedby": "suggest-note",
        },
        text.suggest,
        icon("external", 16),
      ),
      h("p", { id: "suggest-note" }, asked ? text.suggestQueryNote : text.suggestNote),
    ),
  );
}
