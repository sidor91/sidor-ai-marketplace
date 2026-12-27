/** Time for a screen reader to notice that the previous message is gone: it may be the same text. */
const STATUS_DELAY = 100;

/** Connects the copy buttons of a block made of CopyButton.astro and texts to copy. */
export function connectCopy(block: HTMLElement): { reset(): void } {
  const status = block.querySelector("[role=status]") as HTMLElement;
  const rows = [...block.querySelectorAll<HTMLElement>(".command")].map((element) => ({
    button: element.querySelector("[data-copy]") as HTMLButtonElement,
    code: element.querySelector("code") as HTMLElement,
    idle: element.querySelector(".copy-idle") as HTMLElement,
    done: element.querySelector(".copy-done") as HTMLElement,
    manual: element.querySelector(".command-manual") as HTMLElement,
  }));
  type Row = (typeof rows)[number];
  let statusTimer = 0;

  const reset = (): void => {
    clearTimeout(statusTimer);
    status.textContent = "";
    for (const row of rows) show(row, "idle");
  };

  function show({ button, idle, done, manual }: Row, state: "idle" | "done" | "manual"): void {
    button.classList.toggle("btn-on", state === "done");
    idle.hidden = state === "done";
    done.hidden = state !== "done";
    manual.hidden = state !== "manual";
  }

  async function copy(row: Row): Promise<void> {
    const copied = await writeClipboard(row.code.textContent);
    reset();
    show(row, copied ? "done" : "manual");
    if (!copied) getSelection()?.selectAllChildren(row.code);
    statusTimer = window.setTimeout(() => {
      status.textContent = (copied ? block.dataset.copied : block.dataset.manual) as string;
    }, STATUS_DELAY);
  }

  for (const row of rows) row.button.addEventListener("click", () => void copy(row));
  block.addEventListener("change", reset);
  return { reset };
}

/** False if the browser has no clipboard, as on a page without HTTPS, or does not allow to use it. */
async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
