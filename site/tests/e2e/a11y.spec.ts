import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  cards,
  CODE_REVIEW,
  expectAccessible,
  expectNoSideScroll,
  field,
  filter,
  openSearch,
  removeClipboard,
  replaceClipboard,
} from "./helpers.ts";
import { SITES } from "./sites.ts";

const full = SITES.full.url;
const WIDTHS = [320, 700, 1280];
/** The filters open in a dialog only on a narrow screen. */
const NARROW = [320, 640];

interface State {
  name: string;
  widths?: number[];
  open(page: Page, lang: string): Promise<void>;
}

async function openPanel(page: Page, lang: string): Promise<void> {
  await openSearch(page, { type: "skill" }, lang);
  await cards(page).first().getByRole("button").first().click();
  await expect(page.locator("#install-panel")).toBeFocused();
}

async function openDialog(page: Page, lang: string): Promise<void> {
  await openSearch(page, { tag: "review" }, lang);
  await page.locator("#open-filters").click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

async function openReadme(page: Page): Promise<void> {
  await page.locator("#readme details").evaluateAll((all) => all.forEach((details) => details.setAttribute("open", "")));
}

/** The start page without its script, which would open another page. */
async function openStart(page: Page): Promise<void> {
  await page.route("**/*.js", (route) => route.abort());
  await page.route(full, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, body: (await response.text()).replace(/<script[^]*?<\/script>/g, "") });
  });
  await page.goto(full);
  await expect(page.getByRole("main").getByRole("link")).toHaveCount(2);
}

/** Prepares the page for being opened again. */
async function forget(page: Page): Promise<void> {
  await page.unrouteAll();
  await page.evaluate(() => localStorage.clear());
  await page.goto("about:blank");
}

/** Every page of the site in every state that changes what is on it. */
const STATES: State[] = [
  { name: "the start page", open: (page) => openStart(page) },
  {
    name: "404",
    async open(page, lang) {
      await page.goto(`${full}${lang}/gone/`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
    },
  },
  { name: "all plugins", open: (page, lang) => openSearch(page, {}, lang) },
  {
    name: "results with full and partial matches",
    async open(page, lang) {
      await openSearch(page, { q: CODE_REVIEW, category: "quality" }, lang);
      await expect(page.locator(".partial")).toBeVisible();
    },
  },
  {
    name: "a type without results",
    async open(page, lang) {
      await openSearch(page, { q: "agent tdd" }, lang);
      await expect(page.locator("#types-dropped")).toBeVisible();
    },
  },
  {
    name: "nothing found",
    async open(page, lang) {
      await openSearch(page, { q: "review", type: "agent", category: "deploy" }, lang);
      await expect(page.locator(".message-suggest")).toBeVisible();
    },
  },
  {
    name: "the catalog did not load",
    async open(page, lang) {
      await page.route("**/index.json", (route) => route.abort());
      await openSearch(page, { q: "review" }, lang);
      await expect(page.locator("#results").getByRole("button")).toBeVisible();
    },
  },
  {
    name: "all values of a long filter",
    widths: [700, 1280],
    async open(page, lang) {
      await page.goto(`${SITES.manyFilters.url}${lang}/?category=testing`);
      await page.locator("#filters button[aria-expanded=false]").first().click();
      await expect(page.locator("#filters button[aria-expanded=true]")).toBeVisible();
    },
  },
  { name: "the dialog of filters", widths: NARROW, open: openDialog },
  {
    name: "the installation panel after copying",
    async open(page, lang) {
      await replaceClipboard(page);
      await openPanel(page, lang);
      await page.locator("#install-panel [data-copy]").first().click();
      await expect(page.locator("#install-panel").getByRole("status")).not.toBeEmpty();
    },
  },
  {
    name: "the installation panel without the clipboard",
    async open(page, lang) {
      await removeClipboard(page);
      await openPanel(page, lang);
      await page.locator("#install-panel [data-copy]").first().click();
      await expect(page.locator("#install-panel .command-manual").first()).toBeVisible();
    },
  },
  {
    name: "a plugin with everything, opened from a card",
    async open(page, lang) {
      await page.goto(`${full}${lang}/plugins/review-tools/#agent-team/security`);
      await expect(page.locator(":target .component-note")).toBeVisible();
      await openReadme(page);
    },
  },
  { name: "a plugin that runs nothing", open: async (page, lang) => void (await page.goto(`${full}${lang}/plugins/test-tools/`)) },
  { name: "an external plugin", open: async (page, lang) => void (await page.goto(`${full}${lang}/plugins/remote-tools/`)) },
  {
    name: "a plugin with dependencies",
    open: async (page, lang) => void (await page.goto(`${SITES.dependencies.url}${lang}/plugins/team-flow/`)),
  },
  {
    name: "an external plugin with dependencies",
    open: async (page, lang) => void (await page.goto(`${SITES.dependencies.url}${lang}/plugins/remote-kit/`)),
  },
  {
    name: "the installation panel with dependencies",
    async open(page, lang) {
      await page.goto(`${SITES.dependencies.url}${lang}/`);
      await cards(page).filter({ hasText: "team-flow" }).getByRole("button").first().click();
      await expect(page.locator("[data-dependencies-of=team-flow]")).toBeVisible();
    },
  },
  {
    name: "a hostile README",
    async open(page, lang) {
      await page.goto(`${SITES.hostile.url}${lang}/plugins/hostile-tools/`);
      await openReadme(page);
    },
  },
  {
    name: "an empty bundle",
    async open(page, lang) {
      await page.goto(`${full}${lang}/bundle/`);
      await expect(page.locator("#bundle-empty")).toBeVisible();
    },
  },
  {
    name: "a bundle from a link",
    async open(page, lang) {
      await page.goto(`${full}${lang}/bundle/?p=review-tools,test-tools,remote-tools,gone-tools`);
      await expect(page.getByRole("article")).toHaveCount(3);
      await expect(page.locator("#bundle-save")).toBeVisible();
    },
  },
  {
    name: "a saved bundle",
    async open(page, lang) {
      await page.goto(`${full}${lang}/bundle/?p=review-tools,test-tools,remote-tools`);
      await page.locator("#bundle-save").click();
      await expect(page.getByRole("article").getByRole("button")).toHaveCount(3);
    },
  },
  {
    name: "a bundle with dependencies",
    async open(page, lang) {
      await page.goto(`${SITES.dependencies.url}${lang}/bundle/?p=team-flow,docs-flow`);
      await expect(page.locator("#dependencies")).toBeVisible();
    },
  },
  {
    name: "cards of plugins from the bundle",
    async open(page, lang) {
      await page.goto(`${full}${lang}/bundle/?p=review-tools`);
      await page.locator("#bundle-save").click();
      await openSearch(page, {}, lang);
      await expect(page.getByRole("button", { pressed: true })).toHaveCount(1);
    },
  },
  {
    name: "an empty catalog",
    async open(page, lang) {
      for (const path of ["bundle/", ""]) await page.goto(`${SITES.empty.url}${lang}/${path}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    },
  },
];

for (const { name, widths = WIDTHS, open } of STATES) {
  for (const width of widths) {
    test(`WCAG, both themes: ${name}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const lang of ["uk", "en"]) {
        await open(page, lang);
        await expectAccessible(page);
        await expectNoSideScroll(page);
        await forget(page);
      }
    });
  }

  test(`the keyboard reaches everything and the focus is visible: ${name}`, async ({ page }) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 640 });
      await open(page, "uk");
      await walk(page);
      await forget(page);
    }
  });

  test(`large text fits: ${name}`, async ({ page }) => {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      await open(page, "uk");
      const before = await textSize(page);
      // What the browser does when the user sets a font twice as large.
      await page.addStyleTag({ content: "html { font-size: 200% }" });
      expect(await textSize(page)).toBe(before * 2);
      await expectNoSideScroll(page);
      expect(await cutTexts(page), `${width} px`).toEqual([]);
      await forget(page);
    }
  });

  test(`nothing moves if the user asks for it: ${name}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: widths[0] as number, height: 800 });
    await open(page, "uk");
    const moving = await page.locator("*").evaluateAll((all) =>
      all
        .filter((element) => {
          const { animationName, transitionDuration, scrollBehavior } = getComputedStyle(element);
          return animationName !== "none" || /[1-9]/.test(transitionDuration) || scrollBehavior === "smooth";
        })
        .map(({ outerHTML }) => outerHTML.slice(0, 100)),
    );
    expect(moving).toEqual([]);
  });
}

/** Safari on macOS goes to links only with Option. */
const tabKey = (page: Page): string =>
  page.context().browser()?.browserType().name() === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";

/** Presses Tab until the element has the focus, as a user without a mouse does. */
async function tabTo(page: Page, target: Locator, modifier: "" | "Shift+" = ""): Promise<void> {
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press(`${modifier}${tabKey(page)}`);
    await expectVisibleFocus(page);
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Tab does not reach ${target}`);
}

/** Goes through the page and checks that every control is reached once, except the other radio buttons of a group. */
async function walk(page: Page): Promise<void> {
  const isModal = await page.getByRole("dialog").isVisible();
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    getSelection()?.removeAllRanges();
    scrollTo(0, 0);
  });
  const controls = "a[href], button, input, summary, [tabindex='0']";
  const expected = await page.locator(controls).evaluateAll(
    (all, isModal) =>
      all.filter(
        (element) =>
          element.checkVisibility() &&
          (!isModal || element.closest("dialog")) &&
          !(element instanceof HTMLInputElement && element.type === "radio" && !element.checked),
      ).length,
    isModal,
  );
  const reached = new Set<string>();
  for (let i = 0; i < expected * 2 + 5 && reached.size < expected; i++) {
    await page.keyboard.press(tabKey(page));
    await expectVisibleFocus(page);
    const id = await page.evaluate((controls) => {
      const element = document.activeElement as HTMLElement | null;
      // The focus is in the browser itself, or on a box that scrolls: Firefox stops there too.
      if (!element?.matches(controls)) return undefined;
      element.dataset.stop ??= String(document.querySelectorAll("[data-stop]").length);
      return element.dataset.stop;
    }, controls);
    if (id !== undefined) reached.add(id);
  }
  expect(reached.size).toBe(expected);
}

/** The focused element has an outline and is not behind something else. */
async function expectVisibleFocus(page: Page): Promise<void> {
  // WebKit may scroll to the element a moment after the key is pressed.
  await expect.poll(() => focusProblem(page)).toBe("");
}

/** What hides the focus from the user; empty if nothing does. */
const focusProblem = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const element = document.activeElement as HTMLInputElement | null;
    if (!element || element === document.body || element === document.documentElement) return "";
    // A radio button is hidden, and its label shows the focus.
    const shown = element.type === "radio" ? (element.labels?.[0] as HTMLElement) : element;
    const { outlineStyle, outlineWidth } = getComputedStyle(shown);
    if (outlineStyle === "none" || parseFloat(outlineWidth) < 2) return `no outline: ${shown.outerHTML.slice(0, 150)}`;
    const points = [...shown.getClientRects()].flatMap(({ left, top, width, height }) =>
      [0.1, 0.5, 0.9].flatMap((x) => [0.1, 0.5, 0.9].map((y) => [left + width * x, top + height * y] as const)),
    );
    const isSeen = points.some(([x, y]) => {
      const top = document.elementFromPoint(x, y);
      return top !== null && shown.contains(top);
    });
    return isSeen ? "" : `behind something: ${shown.outerHTML.slice(0, 150)}`;
  });

const textSize = (page: Page): Promise<number> => page.evaluate(() => parseFloat(getComputedStyle(document.body).fontSize));

/** Texts that do not fit in their boxes and cannot be scrolled to. A field scrolls itself. */
const cutTexts = (page: Page): Promise<string[]> =>
  page.locator("body *:not(input, .visually-hidden, .visually-hidden *)").evaluateAll((all) =>
    all
      .filter((element) => {
        const { overflowX, overflowY } = getComputedStyle(element);
        const isCut = (overflow: string, content: number, box: number): boolean =>
          (overflow === "hidden" || overflow === "clip") && content > box + 1;
        return (
          element.getClientRects().length > 0 &&
          (isCut(overflowX, element.scrollWidth, element.clientWidth) || isCut(overflowY, element.scrollHeight, element.clientHeight))
        );
      })
      .map(({ outerHTML }) => outerHTML.slice(0, 100)),
  );

test("without a mouse: from a request to a copied command", async ({ page }) => {
  const copied = await replaceClipboard(page);
  await openSearch(page);
  await tabTo(page, field(page));
  await page.keyboard.insertText(CODE_REVIEW);
  await expect(page.getByRole("status").first()).toHaveText("Знайдено: 1. Частковий збіг: 2");

  await tabTo(page, page.getByRole("button", { name: "Зняти фільтр із запиту: Скіл" }));
  const install = cards(page).first().getByRole("button", { name: "Встановити плагін review-tools" });
  await tabTo(page, install);
  await page.keyboard.press("Enter");
  const panel = page.getByRole("region", { name: "Встановити плагін review-tools" });
  await expect(panel).toBeFocused();

  await tabTo(page, panel.getByRole("radio", { name: "Термінал" }));
  await page.keyboard.press("ArrowRight");
  await tabTo(page, panel.getByRole("button", { name: /^Копіювати 2/ }));
  await page.keyboard.press("Enter");
  await expect(panel.getByRole("status")).toHaveText("Скопійовано");
  expect(await copied()).toEqual(["/plugin install review-tools@fixture-market"]);

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(install).toBeFocused();
});

test("without a mouse: the dialog of filters keeps the focus inside and gives it back", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openSearch(page);
  const opener = page.locator("#open-filters");
  await tabTo(page, opener);
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Фільтри" });
  await expect(dialog.getByRole("button", { name: "Закрити" })).toBeFocused();

  await tabTo(page, filter(page, "Агент"));
  await page.keyboard.press("Space");
  await expect(dialog.getByRole("status")).toHaveText("Знайдено: 2");
  await tabTo(page, dialog.getByRole("button", { name: "Зняти фільтри" }));
  // The next stop is the browser or the start of the dialog, never the page behind it.
  await page.keyboard.press(tabKey(page));
  await page.keyboard.press(tabKey(page));
  expect(await page.evaluate(() => document.activeElement === document.body || document.activeElement?.closest("dialog") !== null)).toBe(true);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(opener).toHaveAccessibleName("Фільтри: 1");
});

test("without a mouse: from a card to the bundle of a team", async ({ page }) => {
  const copied = await replaceClipboard(page);
  await openSearch(page);
  const add = cards(page).filter({ hasText: "review-tools" }).locator("[data-bundle-plugin]");
  await tabTo(page, add);
  await page.keyboard.press("Space");
  await expect(add).toBeFocused();
  await expect(add).toHaveAccessibleName("У наборі review-tools");

  await page.goto(`${full}uk/plugins/test-tools/`);
  await tabTo(page, page.getByRole("button", { name: "Додати до набору test-tools" }));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByRole("link", { name: "Набір: 2" }), "Shift+");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/uk\/bundle\/$/);

  await tabTo(page, page.getByRole("button", { name: "Прибрати з набору test-tools" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Плагіни: 1" })).toBeFocused();
  await expect(page.locator("#bundle-status")).toHaveText("Плагіни: 1");

  await tabTo(page, page.getByRole("button", { name: "Копіювати Команди для кожного учасника" }));
  await page.keyboard.press("Enter");
  await expect(page.locator("#bundle-outputs").getByRole("status")).toHaveText("Скопійовано");
  expect((await copied()).join()).toContain("claude plugin install review-tools@fixture-market --scope project");
});

test("without a mouse: the sections of a plugin and the other language", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(`${full}uk/plugins/review-tools/`);
  await tabTo(page, page.locator("summary").filter({ hasText: "Розділи сторінки" }));
  await page.keyboard.press("Enter");
  await tabTo(page, page.getByRole("link", { name: "Компоненти" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#components$/);
  // The next stop is in the section, not at the top of the page.
  await page.keyboard.press(tabKey(page));
  await expect(page.locator("#components a").first()).toBeFocused();

  await page.goto(`${full}uk/gone/`);
  await tabTo(page, page.getByRole("link", { name: "Перейти до пошуку" }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/uk\/$/);
  await tabTo(page, page.getByRole("link", { name: "English" }));
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("the link to GitHub says before the click what will happen", async ({ page }) => {
  await openSearch(page, { q: "qqqqzzzz" });
  await expect(page.getByRole("link", { name: "Запропонувати артефакт" })).toHaveAccessibleDescription(
    "Відкриється GitHub. Ваш запит потрапить туди лише після натискання.",
  );
});

test("the chosen place is seen without the colors of the site", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto(`${full}uk/plugins/review-tools/`);
  const color = (name: string): Promise<string> =>
    page.locator("#install .seg label", { hasText: name }).evaluate((label) => getComputedStyle(label).color);
  expect(await color("Термінал")).not.toBe(await color("Сесія Claude Code"));
});
