import { fill, messagesFor } from "../i18n/index.ts";
import type { Artifact, ArtifactType, CatalogIndex } from "../indexer/types.ts";
import { browse, createSearchInSteps, type Hit, type Search, type SearchResult } from "../search/engine.ts";
import { tokenize } from "../search/normalize.ts";
import {
  formatState,
  type PageState,
  parseState,
  withFilter,
  withoutFilters,
  withoutQueryType,
  withText,
} from "../search/url-state.ts";
import { artifactCard } from "./ArtifactCard.ts";
import { button, byId, h, icon } from "./dom.ts";
import { emptyState } from "./EmptyState.ts";
import { connectFilters, type FilterGroup } from "./Filters.ts";
import { connectInstallPanel } from "./InstallPanel.ts";
import { keepAddress } from "./LanguageSwitch.ts";

/** Browsers limit how often a page may change its address, so typing does it with a delay. */
const ADDRESS_DELAY = 300;
/** Text typed after such a pause is a new query: "Back" returns to the previous one. */
const NEW_QUERY_PAUSE = 2000;
/** A screen reader hears the count when the user stops typing, not after every letter. */
const STATUS_DELAY = 700;
/** Cards are added in portions, so that a long list does not delay the first of them. */
const CARDS_AT_ONCE = 24;

const GROUPS: FilterGroup[] = ["types", "categories", "tags"];
const NARROW_SCREEN = "(width <= 640px)";

type Phase = "loading" | "failed" | "ready";

export function startSearchPage(): void {
  const lang = document.documentElement.lang;
  const messages = messagesFor(lang);
  const page = {
    searchForm: byId<HTMLFormElement>("search"),
    input: byId<HTMLInputElement>("q"),
    queryTypes: byId("query-types"),
    typesDropped: byId("types-dropped"),
    heading: byId("results-title"),
    openFilters: byId<HTMLButtonElement>("open-filters"),
    openFiltersText: byId("open-filters-text"),
    chips: byId("chips"),
    results: byId("results"),
    // The installation panel has its own messages.
    statuses: [...document.querySelectorAll("[role=status]:not(#install-panel *)")],
  };
  const skeleton = [...page.results.childNodes];
  const filters = connectFilters(byId<HTMLFormElement>("filters"), messages, onFilter);
  const dialog = connectDialog(page.openFilters, clearFilters);
  const installPanel = connectInstallPanel(lang, messages, ({ id }) => {
    // The list may have changed since the panel was opened.
    const card = page.results.querySelector(`[data-id="${CSS.escape(id)}"]`);
    (card?.querySelector("button") ?? page.heading).focus();
  });

  /** Comes with the page, so that the first list does not wait for the index. */
  const plugins = JSON.parse(page.results.dataset.plugins as string) as Artifact[];

  let phase: Phase = "loading";
  let search: Search | undefined;
  let state = parseState(location.search, filters.facets);
  let queryTypes: ArtifactType[] = [];
  let drawing = 0;
  let statusTimer = 0;
  let addressTimer = 0;
  let lastTyped = 0;
  let isNewQuery = false;

  page.input.value = state.text;
  page.searchForm.addEventListener("submit", (event) => event.preventDefault());
  page.input.addEventListener("input", onType);
  // Enter or leaving the field.
  page.input.addEventListener("change", finishTyping);
  addEventListener("popstate", () => {
    clearTimeout(addressTimer);
    lastTyped = 0;
    state = parseState(location.search, filters.facets);
    page.input.value = state.text;
    render();
    filters.arrange();
  });
  render();
  filters.arrange();
  void load();

  async function load(): Promise<void> {
    try {
      const response = await fetch(page.results.dataset.index as string);
      if (!response.ok) throw new Error(`The index is not available: ${response.status}`);
      const index = (await response.json()) as CatalogIndex;
      search = await createSearchInSteps(index.artifacts);
      phase = "ready";
    } catch (error) {
      console.error(error);
      phase = "failed";
    }
    // The list of plugins is already complete. Drawing it again would take the focus from a card.
    if (!listPlugins()) render();
  }

  function retry(): void {
    phase = "loading";
    render();
    page.heading.focus();
    void load();
  }

  function onType(): void {
    const now = Date.now();
    if (now - lastTyped > NEW_QUERY_PAUSE) isNewQuery = true;
    lastTyped = now;
    state = withText(state, page.input.value);
    clearTimeout(addressTimer);
    addressTimer = window.setTimeout(saveTyped, ADDRESS_DELAY);
    render();
  }

  function saveTyped(): void {
    clearTimeout(addressTimer);
    if (saveAddress(isNewQuery)) isNewQuery = false;
  }

  function finishTyping(): void {
    saveTyped();
    lastTyped = 0;
  }

  function onFilter(group: FilterGroup, value: string, on: boolean): void {
    const type = value as ArtifactType;
    const isQueryType = group === "types" && !on && queryTypes.includes(type);
    change(isQueryType ? withoutQueryType(state, type, queryTypes) : withFilter(state, group, value, on, filters.facets));
  }

  function clearFilters(): void {
    change(withoutFilters(state));
    filters.arrange();
    if (!dialog.isOpen()) page.heading.focus();
  }

  /** For the buttons that disappear when pressed: the focus must not get lost. */
  function removeFilter(next: PageState): void {
    change(next);
    filters.arrange();
    page.heading.focus();
  }

  function change(next: PageState): void {
    finishTyping();
    state = next;
    render();
    saveAddress(true);
  }

  /** False if the address already shows the state. */
  function saveAddress(asNewEntry: boolean): boolean {
    const query = formatState(state);
    if (query === location.search) return false;
    const url = `${location.pathname}${query}`;
    if (asNewEntry) history.pushState(null, "", url);
    else history.replaceState(null, "", url);
    keepAddress();
    return true;
  }

  /** What the page can show without the index. */
  function listPlugins(): SearchResult | undefined {
    const { text, types, categories, tags } = state;
    if (types.length > 0 || tokenize(text).length > 0) return undefined;
    return { hits: browse(plugins, { categories, tags }), partial: [], types: [], typesDropped: false };
  }

  function render(): void {
    const { text, types, categories, tags, dropped } = state;
    const result = search
      ? search(text, { types, categories, tags }, { typeFilter: dropped.length === 0 })
      : listPlugins();
    queryTypes = result && !result.typesDropped ? result.types : [];
    const selected = GROUPS.flatMap((group) => state[group].map((value) => ({ group, value: value as string })));
    const labels = selected.map(({ group, value }) => filters.labelOf(group, value));

    filters.show(state, queryTypes);

    page.queryTypes.hidden = queryTypes.length === 0;
    page.queryTypes.replaceChildren(
      h("span", {}, messages.filters.typeFromQuery),
      ...queryTypes.map((type) =>
        chip("chip chip-query", messages.filters.removeFromQuery, messages.types[type], () =>
          removeFilter(withoutQueryType(state, type, queryTypes)),
        ),
      ),
    );
    const droppedText = result?.typesDropped ? typesDroppedText(result.types) : "";
    page.typesDropped.hidden = !droppedText;
    page.typesDropped.replaceChildren(icon("info", 20), h("span", {}, droppedText));

    const nothing = result !== undefined && result.hits.length === 0 && result.partial.length === 0;
    page.openFiltersText.textContent =
      selected.length > 0 ? fill(messages.filters.titleWithCount, { count: selected.length }) : messages.filters.title;
    page.chips.replaceChildren(
      ...selected.map(({ group, value }, i) =>
        chip("chip chip-manual", messages.filters.remove, labels[i] as string, () =>
          removeFilter(withFilter(state, group, value, false, filters.facets)),
        ),
      ),
      // When nothing is found, this button is next to the explanation.
      ...(selected.length > 0 && !nothing ? [button("btn btn-text", clearFilters, messages.filters.clear)] : []),
    );

    const heading = headingFor(result, selected.length > 0);
    page.heading.textContent = heading;
    dialog.show(result ? result.hits.length + result.partial.length : undefined, selected.length > 0);
    renderResults(result, nothing, labels);
    const partial = result?.partial.length ? fill(messages.results.partial, { count: result.partial.length }) : "";
    announce([droppedText, heading, partial].filter(Boolean).join(". "));
  }

  function renderResults(result: SearchResult | undefined, nothing: boolean, labels: string[]): void {
    const current = ++drawing;
    const isWaiting = !result && phase === "loading";
    page.results.setAttribute("aria-busy", String(isWaiting));
    if (isWaiting) return page.results.replaceChildren(...skeleton);
    if (!result) {
      return page.results.replaceChildren(
        h(
          "div",
          { class: "message" },
          h("p", {}, messages.results.failedNote),
          button("btn btn-main", retry, messages.results.retry),
        ),
      );
    }
    if (nothing) return page.results.replaceChildren(emptyState(state.text, labels, messages, clearFilters));

    const full = h("div", { class: "cards" });
    const partial = h("div", { class: "cards" });
    const waiting = [
      ...result.hits.map((hit) => ({ hit, list: full })),
      ...result.partial.map((hit) => ({ hit, list: partial })),
    ];
    const drawNext = (): void => {
      if (current !== drawing) return;
      for (const { hit, list } of waiting.splice(0, CARDS_AT_ONCE)) list.append(cardFor(hit));
      if (waiting.length > 0) setTimeout(drawNext);
    };
    drawNext();
    page.results.replaceChildren(
      ...(result.hits.length > 0 ? [full] : []),
      ...(result.partial.length > 0
        ? [
            h(
              "div",
              { class: "partial" },
              h("h2", {}, fill(messages.results.partial, { count: result.partial.length })),
              h("p", { class: "muted" }, messages.results.partialNote),
              partial,
            ),
          ]
        : []),
    );
  }

  function cardFor(hit: Hit): HTMLElement {
    return artifactCard(hit, lang, messages, installPanel.open);
  }

  function headingFor(result: SearchResult | undefined, hasFilters: boolean): string {
    if (!result) return phase === "loading" ? messages.results.loading : messages.results.failed;
    const count = result.hits.length;
    if (count === 0) return result.partial.length > 0 ? messages.results.noFullMatches : messages.nothing.title;
    const isWholeCatalog = !hasFilters && tokenize(state.text).length === 0;
    return fill(isWholeCatalog ? messages.results.all : messages.results.found, { count });
  }

  function typesDroppedText(types: ArtifactType[]): string {
    const list = new Intl.ListFormat(lang, { type: "disjunction" }).format(types.map((type) => messages.typesMissing[type]));
    const text = fill(messages.filters.typesDropped, { types: list });
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function announce(text: string): void {
    clearTimeout(statusTimer);
    statusTimer = window.setTimeout(() => {
      for (const status of page.statuses) status.textContent = text;
    }, STATUS_DELAY);
  }

  function chip(className: string, action: string, label: string, onClick: () => void): HTMLButtonElement {
    return button(
      className,
      onClick,
      ...(className.includes("chip-query") ? [icon("search", 14)] : []),
      h("span", { class: "visually-hidden" }, `${action} `),
      h("span", {}, label),
      icon("remove", 12),
    );
  }

  /** On a narrow screen the same form of filters opens in a dialog. */
  function connectDialog(opener: HTMLButtonElement, onClear: () => void) {
    const element = byId<HTMLDialogElement>("filters-dialog");
    const form = byId("filters");
    const home = form.parentElement as HTMLElement;
    const showResults = byId<HTMLButtonElement>("show-results");
    const clear = byId<HTMLButtonElement>("clear-filters");
    const close = (): void => element.close();

    opener.addEventListener("click", () => {
      byId("filters-dialog-content").append(form);
      element.showModal();
    });
    element.addEventListener("close", () => home.append(form));
    showResults.addEventListener("click", close);
    byId("close-filters").addEventListener("click", close);
    clear.addEventListener("click", () => {
      showResults.focus();
      onClear();
    });
    matchMedia(NARROW_SCREEN).addEventListener("change", ({ matches }) => {
      if (!matches) close();
    });

    return {
      isOpen: () => element.open,
      show(count: number | undefined, hasFilters: boolean): void {
        showResults.textContent =
          count === undefined ? messages.filters.close : fill(messages.filters.showResults, { count });
        clear.hidden = !hasFilters;
      },
    };
  }
}
