import { fill, type Messages } from "../i18n/index.ts";
import type { Artifact } from "../indexer/types.ts";
import { installCommand, PLACES } from "../install.ts";
import { pluginHref } from "../links.ts";
import { connectCopy } from "./copy.ts";
import { byId } from "./dom.ts";

/**
 * Connects the panel made by InstallPanel.astro. `returnFocus` is called when the user closes
 * the panel, with the artifact whose card has opened it.
 */
export function connectInstallPanel(
  lang: string,
  messages: Messages,
  returnFocus: (artifact: Artifact) => void,
): { open(artifact: Artifact): void } {
  const panel = byId("install-panel");
  const title = byId("install-title");
  const whole = byId("install-whole");
  const execution = byId<HTMLAnchorElement>("install-execution");
  const copying = connectCopy(panel.querySelector(".install") as HTMLElement);
  let opened: Artifact | undefined;

  function open(artifact: Artifact): void {
    const { type, name, plugin } = artifact;
    opened = artifact;
    title.textContent = fill(messages.install.title, { plugin });
    whole.hidden = type === "plugin";
    whole.textContent = type === "plugin" ? "" : fill(messages.install.whole[type], { name });
    for (const note of panel.querySelectorAll<HTMLElement>("[data-dependencies-of]")) {
      note.hidden = note.dataset.dependenciesOf !== plugin;
    }
    execution.href = `${pluginHref(lang, plugin)}#execution`;
    for (const place of PLACES) {
      const code = panel.querySelector(`[data-place=${place}] [data-step=install]`) as HTMLElement;
      code.textContent = installCommand(place, plugin, panel.dataset.marketplace as string);
    }
    copying.reset();
    panel.hidden = false;
    panel.scrollTop = 0;
    // The panel is already in sight, so the cards must stay where they are.
    panel.focus({ preventScroll: true });
  }

  function close(): void {
    panel.hidden = true;
    if (opened) returnFocus(opened);
  }

  byId("close-install").addEventListener("click", close);
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });
  // Keeps what has the focus from being behind the panel.
  new ResizeObserver(() => {
    document.documentElement.style.scrollPaddingBottom = `${panel.offsetHeight}px`;
  }).observe(panel);
  // Firefox does not scroll to an element that it sees behind the panel. A click must not move
  // the page, so this is only for the keyboard.
  document.addEventListener("focusin", ({ target }) => {
    if (panel.hidden || !(target instanceof Element) || panel.contains(target)) return;
    if (target.matches(":focus-visible")) target.scrollIntoView({ block: "nearest" });
  });

  return { open };
}
