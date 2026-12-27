import { type Browser, expect, type Locator, type Page, test } from "@playwright/test";
import {
  cards,
  CODE_REVIEW,
  expectAccessible,
  expectNoSideScroll,
  names,
  openSearch,
  removeClipboard,
  replaceClipboard,
  selection,
} from "./helpers.ts";
import { SITES } from "./sites.ts";

const KEY = "sidor-ai-marketplace:bundle";
const ADD = "Додати до набору review-tools";
const ADDED = "У наборі review-tools";

const link = (page: Page): Locator => page.getByRole("banner").getByRole("link", { name: /^(Набір|Bundle)/ });
const title = (page: Page): Locator => page.locator("#plugins-title");
const plugins = (page: Page): Locator => page.getByRole("article").getByRole("heading", { level: 3 });
const output = (page: Page, name: string): Locator => page.getByRole("region", { name });
const save = (page: Page): Locator => page.getByRole("button", { name: "Зберегти собі" });
const stored = (page: Page): Promise<string | null> => page.evaluate((key) => localStorage.getItem(key), KEY);

async function openBundle(page: Page, query = "", lang = "uk", site = SITES.full): Promise<void> {
  await page.goto(`${site.url}${lang}/bundle/${query}`);
}

/** Puts a text into the storage once, before the first page is opened. */
async function store(page: Page, text: string): Promise<void> {
  await page.addInitScript(
    ([key, value]) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
    },
    [KEY, text] as const,
  );
}

const forbidStorage = (page: Page): Promise<unknown> =>
  page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("denied", "SecurityError");
      },
    }),
  );

/** What the page shows in a browser that has never opened the site. */
async function inCleanProfile(browser: Browser, url: string, check: (page: Page) => Promise<void>): Promise<void> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(url);
  await check(page);
  await context.close();
}

test("all cards of a plugin show that it is in the bundle", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  await expect(link(page)).toHaveText("Набір: 0");
  await expect(cards(page)).toHaveCount(3);
  await expect(page.getByRole("button", { name: ADD })).toHaveCount(2);

  await page.getByRole("button", { name: ADD }).first().click();
  await expect(page.getByRole("button", { name: ADDED, pressed: true })).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Додати до набору test-tools", pressed: false })).toHaveCount(1);
  await expect(page.getByRole("button", { name: ADDED }).first()).toBeFocused();
  await expect(link(page)).toHaveText("Набір: 1");

  await openSearch(page);
  await expect(cards(page).filter({ hasText: "review-tools" }).getByRole("button", { name: ADDED })).toBeVisible();
  await expect(cards(page).filter({ hasText: "test-tools" }).getByRole("button", { name: "Додати до набору test-tools" })).toBeVisible();
  await page.getByRole("button", { name: ADDED }).click();
  await expect(page.getByRole("button", { name: ADD, pressed: false })).toBeVisible();
  await expect(link(page)).toHaveText("Набір: 0");
});

test("a plugin is added on its page and shown in the bundle", async ({ page }) => {
  await openSearch(page);
  await names(page).getByRole("link", { name: "review-tools" }).click();
  await page.getByRole("button", { name: ADD }).click();
  await expect(page.getByRole("button", { name: ADDED, pressed: true })).toBeVisible();

  await link(page).click();
  await expect(page).toHaveURL(/\/uk\/bundle\/$/);
  await expect(page).toHaveTitle("Набір для команди | sidor-ai");
  await expect(title(page)).toHaveText("Плагіни: 1");
  await expect(plugins(page)).toHaveText(["review-tools"]);

  await page.goBack();
  await page.goBack();
  await expect(cards(page).getByRole("button", { name: ADDED })).toBeVisible();
});

test("the bundle says what every plugin runs", async ({ page }) => {
  await openBundle(page, "?p=review-tools,test-tools,remote-tools");
  const block = (plugin: string): Locator =>
    page.getByRole("region", { name: `${plugin} Що виконується на вашій машині` });
  await expect(block("review-tools").getByRole("heading", { level: 5 })).toHaveCount(6);
  await expect(block("review-tools")).toContainText("${CLAUDE_PLUGIN_ROOT}/scripts/no-force-push.sh");
  await expect(block("test-tools")).toContainText("Хуків, серверів і команд, що запускаються автоматично, не знайдено.");
  await expect(block("remote-tools")).toContainText("Зовнішнє джерело, вміст не проаналізовано");
  const ids = await page.locator("[id]").evaluateAll((all) => all.map(({ id }) => id));
  expect(new Set(ids).size).toBe(ids.length);
});

test("the link opens the same bundle in a clean browser", async ({ page, browser }) => {
  const copied = await replaceClipboard(page);
  await store(page, '["test-tools","review-tools"]');
  await openBundle(page);
  await output(page, "Посилання на набір").getByRole("button").click();
  await output(page, "Налаштування репозиторію").getByRole("button").click();
  await output(page, "Команди для кожного учасника").getByRole("button").click();
  await expect(page.locator("#bundle-outputs").getByRole("status")).toHaveText("Скопійовано");
  const [url = "", settings = "", commands = ""] = await copied();

  expect(url).toBe(`${SITES.full.url}uk/bundle/?p=test-tools,review-tools`);
  expect(JSON.parse(settings)).toEqual({
    extraKnownMarketplaces: { "fixture-market": { source: { source: "github", repo: "sidor91/sidor-ai-marketplace" } } },
    enabledPlugins: { "test-tools@fixture-market": true, "review-tools@fixture-market": true },
  });
  expect(commands.split("\n")).toEqual([
    "claude plugin marketplace add sidor91/sidor-ai-marketplace",
    "claude plugin install test-tools@fixture-market --scope project",
    "claude plugin install review-tools@fixture-market --scope project",
  ]);

  await inCleanProfile(browser, url, async (other) => {
    await expect(plugins(other)).toHaveText(["test-tools", "review-tools"]);
    await expect(other.locator("[data-output=settings]")).toHaveText(settings);
    await expect(link(other)).toHaveText("Набір: 0");
    expect(await stored(other)).toBeNull();
  });
});

test("a bundle from a link replaces the user's own one only after a click", async ({ page }) => {
  await store(page, '["test-tools"]');
  await openBundle(page, "?p=review-tools,remote-tools");
  await expect(plugins(page)).toHaveText(["review-tools", "remote-tools"]);
  await expect(page.getByText("Зараз у ньому плагінів: 1.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Прибрати з набору" })).toHaveCount(0);
  await expect(link(page)).toHaveText("Набір: 1");
  expect(await stored(page)).toBe('["test-tools"]');

  await page.getByRole("link", { name: "Відкрити мій набір" }).click();
  await expect(plugins(page)).toHaveText(["test-tools"]);
  await page.goBack();

  await save(page).click();
  await expect(page).toHaveURL(/\/uk\/bundle\/$/);
  await expect(title(page)).toBeFocused();
  await expect(page.locator("#bundle-status")).toHaveText("Набір збережено у вашому браузері.");
  await expect(page.locator("#bundle-notices")).toContainText("Набір збережено у вашому браузері.");
  await expect(plugins(page)).toHaveText(["review-tools", "remote-tools"]);
  await expect(link(page)).toHaveText("Набір: 2");
  expect(await stored(page)).toBe('["review-tools","remote-tools"]');

  await page.goBack();
  await expect(page).toHaveURL(/\?p=review-tools,remote-tools$/);
  await expect(page.getByText("Він збігається з вашим власним набором.")).toBeVisible();
  await expect(save(page)).toBeHidden();
});

test("unknown names are skipped with a warning", async ({ page }) => {
  const attack = `<img src=x onerror="window.attacked=true">`;
  await openBundle(page, `?p=gone-tools,${encodeURIComponent(attack)},review-tools,review-tools`);
  await expect(plugins(page)).toHaveText(["review-tools"]);
  await expect(page.locator("#bundle-notices")).toHaveText(
    "Цих плагінів немає в каталозі, тому їх пропущено: gone-tools. Пропущено інших невідомих назв: 1.",
  );
  await expect(page.locator("[data-output=share]")).toHaveText(/\?p=review-tools$/);
  await expectAccessible(page);

  await openBundle(page, "?p=gone-tools");
  await expect(page.getByText("У посиланні немає жодного плагіна з каталогу.")).toBeVisible();
  await expect(save(page)).toBeHidden();
  await expect(page.locator("#bundle-body")).toBeHidden();
  expect(await page.evaluate(() => "attacked" in window)).toBe(false);
});

test("removing plugins keeps the focus and ends with an explanation", async ({ page }) => {
  await store(page, '["test-tools","review-tools"]');
  await openBundle(page);
  await page.getByRole("button", { name: "Прибрати з набору test-tools" }).click();
  await expect(plugins(page)).toHaveText(["review-tools"]);
  await expect(title(page)).toBeFocused();
  await expect(page.locator("#bundle-status")).toHaveText("Плагіни: 1");
  await expect(page.locator("[data-output=commands]")).not.toContainText("test-tools");

  await page.getByRole("button", { name: "Прибрати з набору review-tools" }).click();
  await expect(page.locator("#bundle-empty-text")).toBeFocused();
  await expect(link(page)).toHaveText("Набір: 0");
  await page.getByRole("link", { name: "Знайти плагіни" }).click();
  await expect(page).toHaveURL(/\/uk\/$/);
});

for (const text of ["{broken", '{"plugins":["review-tools"]}', "null"]) {
  test(`broken data in the storage does not break the pages: ${text}`, async ({ page }) => {
    const errors: Error[] = [];
    page.on("pageerror", (error) => errors.push(error));
    await store(page, text);
    await openBundle(page);
    await expect(page.locator("#bundle-empty-text")).toBeVisible();
    await openSearch(page, { q: CODE_REVIEW });
    await page.getByRole("button", { name: ADD }).first().click();
    await expect(link(page)).toHaveText("Набір: 1");
    expect(await stored(page)).toBe('["review-tools"]');
    expect(errors).toEqual([]);
  });
}

test("without the storage the bundle goes to its page in the link", async ({ page }) => {
  await forbidStorage(page);
  await openSearch(page, { q: CODE_REVIEW });
  await page.getByRole("button", { name: ADD }).first().click();
  await expect(page.getByRole("button", { name: ADDED })).toHaveCount(2);
  await expect(link(page)).toHaveText("Набір: 1");

  await link(page).click();
  await expect(page).toHaveURL(/\/uk\/bundle\/\?p=review-tools$/);
  await expect(plugins(page)).toHaveText(["review-tools"]);
  await save(page).click();
  await expect(page.locator("#bundle-notices")).toContainText("Браузер не дозволив зберегти набір");
  await expect(plugins(page)).toHaveText(["review-tools"]);
});

test("another tab shows the change", async ({ page, context }) => {
  await openBundle(page);
  await expect(page.locator("#bundle-empty-text")).toBeVisible();
  const other = await context.newPage();
  await openSearch(other, { q: CODE_REVIEW });
  await other.getByRole("button", { name: ADD }).first().click();
  await expect(plugins(page)).toHaveText(["review-tools"]);
  await expect(link(page)).toHaveText("Набір: 1");
});

test("without the clipboard the text is selected", async ({ page }) => {
  await removeClipboard(page);
  await openBundle(page, "?p=review-tools");
  await output(page, "Команди для кожного учасника").getByRole("button").click();
  expect(await selection(page)).toContain("claude plugin install review-tools@fixture-market --scope project");
  await expect(output(page, "Команди для кожного учасника")).toContainText("Текст виділено, скопіюйте його вручну.");
});

test("a link to a part of the page leads to it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await openBundle(page, "?p=review-tools#commands");
  await expect(page.getByRole("heading", { name: "Команди для кожного учасника" })).toBeInViewport();
});

test("an empty catalog has no bundle", async ({ page }) => {
  await openBundle(page, "?p=review-tools", "uk", SITES.empty);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Плагінів ще немає");
  await expect(link(page)).toHaveCount(0);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the page explains that it needs it", async ({ page }) => {
    await openBundle(page, "?p=review-tools");
    const note = page.locator("noscript p");
    await expect(note).toBeVisible();
    await expect(note).toContainText("для цієї сторінки потрібен JavaScript");
    await expect(page.getByRole("link", { name: "До пошуку" })).toBeVisible();
    await expect(page.getByRole("button")).toHaveCount(0);
    await page.goto(`${SITES.full.url}uk/plugins/review-tools/`);
    await expect(page.getByRole("button", { name: ADD })).toHaveCount(0);
  });
});

for (const lang of ["uk", "en"]) {
  for (const width of [320, 700, 1280]) {
    test(`the bundle is accessible: ${lang}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await openBundle(page, "", lang);
      await expect(page.locator("#bundle-empty")).toBeVisible();
      await expectAccessible(page);
      await expectNoSideScroll(page);

      await openBundle(page, "?p=review-tools,test-tools,remote-tools,gone-tools", lang);
      await expect(plugins(page)).toHaveCount(3);
      await expectAccessible(page);
      await expectNoSideScroll(page);

      await page.locator("#bundle-save").click();
      await expect(page.getByRole("article").getByRole("button")).toHaveCount(3);
      await expectAccessible(page);
      await expectNoSideScroll(page);

      await openSearch(page, { type: "skill" }, lang);
      await expect(page.getByRole("button", { pressed: true })).toHaveCount(3);
      await expectAccessible(page);
      await expectNoSideScroll(page);
    });
  }
}
