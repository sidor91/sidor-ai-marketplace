import { formatShared } from "../bundle/share.ts";
import { type BundleStore, createStore } from "../bundle/store.ts";
import type { Messages } from "../i18n/index.ts";
import { h, icon } from "./dom.ts";

/** Sent to the document when the user's own bundle may have changed, also in another tab. */
export const BUNDLE_CHANGE = "bundlechange";

let store: BundleStore | undefined;

/** The user's own bundle. The link in the header knows all plugins of the catalog. */
export function ownBundle(): BundleStore {
  store ??= createStore(headerLink()?.dataset.plugins?.split(" ") ?? [], () => localStorage);
  return store;
}

/** The button that adds a plugin to the bundle. All buttons of the plugin show the same state. */
export function bundleButton(plugin: string, messages: Messages): HTMLButtonElement {
  const button = h(
    "button",
    { type: "button", class: "btn", "data-bundle-plugin": plugin },
    h("span", { "data-out": "" }, messages.bundle.add),
    h("span", { "data-in": "" }, icon("check", 16), messages.bundle.added),
    h("span", { class: "visually-hidden" }, plugin),
  );
  showState(button, ownBundle().read().plugins);
  return button;
}

/** Connects the link in the header and all buttons of the page, also those that are added later. */
export function connectBundle(): void {
  document.addEventListener("click", ({ target }) => {
    const button = target instanceof Element ? target.closest<HTMLElement>("[data-bundle-plugin]") : null;
    if (!button) return;
    ownBundle().toggle(button.dataset.bundlePlugin as string);
    showBundle();
  });
  addEventListener("storage", showBundle);
  // The browser may show the page again as it was before the user went to another one.
  addEventListener("pageshow", ({ persisted }) => {
    if (persisted) showBundle();
  });
  showBundle();
}

/** Shows the bundle everywhere on the page. */
export function showBundle(): void {
  const { plugins } = ownBundle().read();
  const link = headerLink();
  if (link) {
    (link.querySelector("[data-count]") as HTMLElement).textContent = `: ${plugins.length}`;
    // If the browser does not keep the bundle, only the link can take it to the next page.
    link.search = ownBundle().isSaved() ? "" : formatShared(plugins);
  }
  for (const button of document.querySelectorAll<HTMLElement>("[data-bundle-plugin]")) showState(button, plugins);
  document.dispatchEvent(new Event(BUNDLE_CHANGE));
}

function showState(button: HTMLElement, plugins: string[]): void {
  const isIn = plugins.includes(button.dataset.bundlePlugin as string);
  const [out, inside] = [button.querySelector<HTMLElement>("[data-out]"), button.querySelector<HTMLElement>("[data-in]")];
  // The bundle page has a button that only removes.
  if (!out || !inside) return;
  button.setAttribute("aria-pressed", String(isIn));
  button.classList.toggle("btn-on", isIn);
  out.hidden = isIn;
  inside.hidden = !isIn;
}

function headerLink(): HTMLAnchorElement | null {
  return document.querySelector<HTMLAnchorElement>("#bundle-link");
}
