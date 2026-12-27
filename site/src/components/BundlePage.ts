import { type Added, addedPlugins, isFromElsewhere } from "../bundle/dependencies.ts";
import { isSameBundle, type Selection } from "../bundle/names.ts";
import { settingsFragment, teamCommands } from "../bundle/output.ts";
import { formatShared, parseShared } from "../bundle/share.ts";
import { fill, messagesFor } from "../i18n/index.ts";
import { BUNDLE_CHANGE, ownBundle, showBundle } from "./BundleButton.ts";
import { connectCopy } from "./copy.ts";
import { byId, h, icon } from "./dom.ts";
import { keepAddress } from "./LanguageSwitch.ts";

/** Shows the user's own bundle or the one from the link. The page has a template for every plugin. */
export function startBundlePage(): void {
  const text = messagesFor(document.documentElement.lang).bundle;
  const page = {
    main: byId("bundle"),
    notices: byId("bundle-notices"),
    shared: byId("bundle-shared"),
    sharedText: byId("bundle-shared-text"),
    save: byId<HTMLButtonElement>("bundle-save"),
    empty: byId("bundle-empty"),
    emptyText: byId("bundle-empty-text"),
    body: byId("bundle-body"),
    heading: byId("plugins-title"),
    list: byId("bundle-list"),
    added: byId("dependencies"),
    addedHeading: byId("dependencies-title"),
    addedList: byId("bundle-dependencies"),
    elsewhere: byId("bundle-elsewhere"),
    status: byId("bundle-status"),
  };
  const templates = templatesBy("plugin");
  const elsewhere = templatesBy("elsewhere");
  const dependencies = new Map(
    [...templates].map(([plugin, { dataset }]) => [plugin, dataset.dependencies?.split(" ").filter(Boolean) ?? []]),
  );
  const known = [...templates.keys()];
  const { name, repo } = page.main.dataset as { name: string; repo: string };
  const copying = connectCopy(byId("bundle-outputs"));
  const own = ownBundle();
  let shown: string[] = [];
  let isJustSaved = false;

  page.save.addEventListener("click", save);
  document.addEventListener(BUNDLE_CHANGE, update);
  addEventListener("popstate", () => {
    isJustSaved = false;
    render();
  });
  render();

  function save(): void {
    const shared = parseShared(location.search, known);
    if (!shared) return;
    isJustSaved = own.write(shared.plugins);
    // The link stays in the history: "Back" opens it again.
    if (isJustSaved) history.pushState(null, "", location.pathname);
    keepAddress();
    showBundle();
    if (isJustSaved) page.heading.focus();
    page.status.textContent = isJustSaved ? text.saved : text.unsaved;
  }

  /** The user has removed a plugin, or the bundle was changed in another tab. */
  function update(): void {
    const before = shown;
    const hadFocus = page.list.contains(document.activeElement);
    render();
    if (parseShared(location.search, known) || isSameBundle(before, shown)) return;
    isJustSaved = false;
    page.status.textContent = shown.length > 0 ? fill(text.plugins, { count: shown.length }) : text.empty;
    // The pressed button is gone, and the focus must not get lost.
    if (hadFocus && !page.list.contains(document.activeElement)) {
      (shown.length > 0 ? page.heading : page.emptyText).focus();
    }
  }

  function render(): void {
    const shared = parseShared(location.search, known);
    const mine = own.read();
    const selection = shared ?? mine;
    const { plugins } = selection;
    shown = plugins;

    page.shared.hidden = !shared;
    if (shared) showShared(plugins, mine.plugins);
    showNotices(selection);

    page.empty.hidden = plugins.length > 0;
    page.emptyText.textContent = shared ? text.sharedEmpty : text.empty;
    page.body.hidden = plugins.length === 0;
    page.heading.textContent = fill(text.plugins, { count: plugins.length });
    page.list.replaceChildren(...plugins.map((plugin) => itemOf(plugin, !shared)));
    const added = addedPlugins(plugins, dependencies);
    showAdded(added);

    const outputs = {
      share: `${location.origin}${location.pathname}${formatShared(plugins)}`,
      settings: settingsFragment([...plugins, ...added.filter((one) => !isFromElsewhere(one)).map(({ id }) => id)], { name, repo }),
      commands: teamCommands(plugins, { name, repo }),
    };
    for (const [id, output] of Object.entries(outputs)) {
      (page.body.querySelector(`[data-output=${id}]`) as HTMLElement).textContent = output;
    }
    copying.reset();
  }

  function showAdded(added: Added[]): void {
    page.added.hidden = added.length === 0;
    page.addedHeading.textContent = fill(text.togetherCount, { count: added.length });
    page.addedList.replaceChildren(...added.map(addedItemOf));
    const hideAll = (selector: string, hidden: boolean): void => {
      for (const element of page.body.querySelectorAll<HTMLElement>(selector)) element.hidden = hidden;
    };
    hideAll('.contents a[href="#dependencies"]', added.length === 0);
    // Plugins from other marketplaces are not in the settings, and the commands do not install them.
    hideAll("[data-with-dependencies]", added.every(isFromElsewhere));

    const first = added.filter(isFromElsewhere).map(({ id }) => id);
    page.elsewhere.hidden = first.length === 0;
    (page.elsewhere.querySelector("span") as HTMLElement).textContent = fill(text.elsewhere, { names: first.join(", ") });
  }

  function showShared(plugins: string[], mine: string[]): void {
    const isMine = own.isSaved() && plugins.length > 0 && isSameBundle(plugins, mine);
    page.save.hidden = isMine || plugins.length === 0;
    const replaced = !page.save.hidden && own.isSaved() && mine.length > 0;
    page.sharedText.textContent = isMine
      ? text.sharedIsMine
      : [text.shared, replaced ? fill(text.replaces, { count: mine.length }) : ""].join(" ").trim();
  }

  function showNotices({ unknown, others }: Selection): void {
    const skipped = [
      unknown.length > 0 ? fill(text.unknown, { names: unknown.join(", ") }) : "",
      others > 0 ? fill(text.others, { count: others }) : "",
    ];
    const notices = [isJustSaved ? text.saved : "", own.isSaved() ? "" : text.unsaved, skipped.filter(Boolean).join(" ")];
    page.notices.replaceChildren(
      ...notices.filter(Boolean).map((notice) => h("p", { class: "notice" }, icon("info", 20), h("span", {}, notice))),
    );
    page.notices.hidden = page.notices.childElementCount === 0;
  }

  function itemOf(plugin: string, canRemove: boolean): Node {
    const item = copyOf(templates.get(plugin));
    if (!canRemove) item.querySelector("[data-bundle-plugin]")?.remove();
    return item;
  }

  function addedItemOf({ id, neededBy }: Added): Node {
    const item = copyOf(templates.get(id) ?? elsewhere.get(id));
    item.querySelector("[data-bundle-plugin]")?.remove();
    const reason = item.querySelector("[data-needed-by]") as HTMLElement;
    reason.hidden = false;
    reason.textContent = fill(text.neededBy, { names: neededBy.join(", ") });
    return item;
  }
}

/** The templates of the page by the value of their `data-` attribute. */
function templatesBy(key: "plugin" | "elsewhere"): Map<string, HTMLTemplateElement> {
  const all = document.querySelectorAll<HTMLTemplateElement>(`template[data-${key}]`);
  return new Map([...all].map((template) => [template.dataset[key] as string, template]));
}

function copyOf(template: HTMLTemplateElement | undefined): DocumentFragment {
  return (template as HTMLTemplateElement).content.cloneNode(true) as DocumentFragment;
}
