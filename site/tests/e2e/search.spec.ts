import { expect, test } from "@playwright/test";
import type { CatalogIndex } from "../../src/indexer/types.ts";
import { cards, CODE_REVIEW, expectAccessible, field, filter, heading, names, openSearch } from "./helpers.ts";
import { SITES } from "./sites.ts";

test("a request in Ukrainian sets the skill filter and finds code-review first", async ({ page }) => {
  await openSearch(page);
  await field(page).fill(CODE_REVIEW);

  await expect(names(page).first()).toHaveText("code-review");
  await expect(page.getByRole("button", { name: "Зняти фільтр із запиту: Скіл" })).toBeVisible();
  await expect(filter(page, "Скіл")).toBeChecked();
  await expect(page.locator("label", { hasText: "Скіл" }).getByText("із запиту")).toBeVisible();
});

test("a card shows all fields and the text that matched", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  const card = cards(page).first();

  await expect(card).toContainText("Скіл");
  await expect(card).toContainText("Категорія: quality");
  await expect(card.getByText("Перевіряє зміни перед мержем")).toHaveAttribute("lang", "uk");
  await expect(card).toContainText("з плагіна review-tools");
  await expect(card.locator("mark")).toHaveText("Code review");
  await expect(card.locator(".card-snippet")).toHaveAttribute("lang", "en");
});

test("the English page shows English descriptions", async ({ page }) => {
  await openSearch(page, { q: "I need a skill for code review" }, "en");
  const card = cards(page).first();

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(card.getByRole("heading")).toHaveText("code-review");
  await expect(card).toContainText("Reviews a diff for correctness bugs.");
  await expect(card).toContainText("from the review-tools plugin");
});

test("without a query all plugins are listed by name", async ({ page }) => {
  await openSearch(page);
  await expect(heading(page)).toHaveText("Усі плагіни: 3");
  await expect(names(page)).toHaveText(["remote-tools", "review-tools", "test-tools"]);
  await expect(cards(page).first()).toContainText("Зовнішнє джерело, вміст не проаналізовано");
  await expect(cards(page).nth(1)).not.toContainText("Зовнішнє джерело");
});

test("partial matches are a separate group", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  await expect(heading(page)).toHaveText("Знайдено: 1");
  await expect(page.getByRole("heading", { name: "Частковий збіг: 2" })).toBeVisible();
});

test("a type without results is dropped with an explanation", async ({ page }) => {
  await openSearch(page, { q: "агент для tdd" });
  await expect(page.getByText("Агентів за цим запитом немає, показано інші типи", { exact: true })).toBeVisible();
  await expect(names(page).filter({ hasText: "tdd" })).toBeVisible();
  await expect(filter(page, "Агент")).not.toBeChecked();
});

test("a screen reader hears the number of results", async ({ page }) => {
  await openSearch(page);
  await field(page).fill(CODE_REVIEW);
  await expect(page.getByRole("status").first()).toHaveText("Знайдено: 1. Частковий збіг: 2");
  await expect(heading(page)).toHaveRole("heading");
});

test("data and the query are shown only as text", async ({ page }) => {
  const attack = `<img src=x onerror="window.attacked = true">`;
  await page.route("**/index.json", async (route) => {
    const response = await route.fetch();
    const index = (await response.json()) as CatalogIndex;
    const [plugin] = index.artifacts;
    if (plugin) Object.assign(plugin, { name: attack, category: attack, description: { en: attack }, body: `zebra ${attack}` });
    await route.fulfill({ json: index });
  });

  await openSearch(page, { q: "zebra" });
  await expect(names(page)).toHaveText([attack]);
  await expect(page.locator(".card-snippet")).toHaveText(`zebra ${attack}`);
  await openSearch(page, { q: `${attack} qwertyuiop`, tag: attack, type: "skill" });
  await expect(page.locator("#results")).toContainText(attack);
  await expect(page.locator("main img")).toHaveCount(0);
  expect(await page.evaluate(() => "attacked" in window)).toBe(false);
});

test("a long list is drawn completely", async ({ page }) => {
  await page.route("**/index.json", async (route) => {
    const response = await route.fetch();
    const index = (await response.json()) as CatalogIndex;
    const plugin = index.artifacts.find(({ id }) => id === "test-tools");
    const copies = Array.from({ length: 100 }, (_, i) => ({ ...plugin, id: `copy-${i}`, name: `copy-${i}` }));
    await route.fulfill({ json: { ...index, artifacts: [...index.artifacts, ...copies] } });
  });
  await openSearch(page, { type: "plugin" });
  await expect(cards(page)).toHaveCount(103);
});

test("the list of plugins does not wait for the index and is not drawn again", async ({ page }) => {
  let send = (): void => undefined;
  const sent = new Promise<void>((resolve) => (send = resolve));
  await page.route("**/index.json", async (route) => {
    await sent;
    await route.continue();
  });
  await openSearch(page, { category: "quality" });
  await expect(names(page)).toHaveText(["review-tools"]);
  const card = cards(page).getByRole("button").first();
  await card.focus();

  send();
  await page.waitForResponse("**/index.json");
  // Time to build the search, after which the page used to draw the list again.
  await page.waitForTimeout(300);
  await expect(card).toBeFocused();
  await field(page).fill(CODE_REVIEW);
  await expect(names(page).first()).toHaveText("code-review");
});

test("without the index the plugins can still be opened", async ({ page }) => {
  await page.route("**/index.json", (route) => route.abort());
  await openSearch(page);
  await expect(heading(page)).toHaveText("Усі плагіни: 3");
  await filter(page, "Скіл").check();
  await expect(heading(page)).toHaveText("Не вдалося завантажити каталог");
  await filter(page, "Скіл").uncheck();
  await expect(cards(page)).toHaveCount(3);
});

test("when the catalog does not load, the query stays and the user can try again", async ({ page }) => {
  await page.route("**/index.json", (route) => route.abort());
  await page.goto(`${SITES.full.url}uk/?${new URLSearchParams({ q: CODE_REVIEW })}`);
  await expect(heading(page)).toHaveText("Не вдалося завантажити каталог");
  await expect(field(page)).toHaveValue(CODE_REVIEW);
  await expectAccessible(page);

  await page.unroute("**/index.json");
  await page.getByRole("button", { name: "Спробувати ще раз" }).click();
  await expect(names(page).first()).toHaveText("code-review");
});
