import { expect, test } from "@playwright/test";
import { cards, CODE_REVIEW, expectAccessible, expectNoSideScroll, field, filter, heading, names, openSearch, parameters } from "./helpers.ts";
import { SITES } from "./sites.ts";

const removeFromQuery = "Зняти фільтр із запиту: Скіл";

test("values of one filter are joined by “or”, different filters by “and”", async ({ page }) => {
  await openSearch(page);
  await filter(page, "Команда").check();
  await expect(names(page)).toHaveText(["changelog", "git:tidy"]);
  await filter(page, "Агент").check();
  await expect(cards(page)).toHaveCount(4);
  await filter(page, "Плагін").check();
  await expect(cards(page)).toHaveCount(7);
  await filter(page, "quality").check();
  await expect(cards(page)).toHaveCount(5);
  await filter(page, "deploy").check();
  await expect(cards(page)).toHaveCount(6);
  await filter(page, "git").check();
  await expect(cards(page)).toHaveCount(5);
  expect(parameters(page)).toEqual([
    "type=plugin",
    "type=agent",
    "type=command",
    "category=deploy",
    "category=quality",
    "tag=git",
  ]);
});

test("a link repeats the results in a new tab", async ({ page, context }) => {
  await openSearch(page);
  await field(page).fill("review");
  await filter(page, "Агент").check();
  await filter(page, "quality").check();
  const expected = await names(page).allTextContents();
  expect(expected.length).toBeGreaterThan(0);

  const copy = await context.newPage();
  await copy.goto(page.url());
  await expect(names(copy)).toHaveText(expected);
  await expect(field(copy)).toHaveValue("review");
  await expect(filter(copy, "Агент")).toBeChecked();
  await expect(filter(copy, "quality")).toBeChecked();
});

test("“Back” and “Forward” go through the states", async ({ page }) => {
  await openSearch(page);
  await field(page).pressSequentially("review");
  await filter(page, "Агент").check();
  await expect(names(page)).toHaveText(["reviewer", "team:security-reviewer"]);

  await page.goBack();
  await expect(filter(page, "Агент")).not.toBeChecked();
  await expect(field(page)).toHaveValue("review");
  expect(parameters(page)).toEqual(["q=review"]);

  // The whole word is one step, not one for each letter.
  await page.goBack();
  await expect(field(page)).toHaveValue("");
  await expect(heading(page)).toHaveText("Усі плагіни: 3");

  await page.goForward();
  await page.goForward();
  await expect(names(page)).toHaveText(["reviewer", "team:security-reviewer"]);
});

test("unknown values in the address are ignored", async ({ page }) => {
  await openSearch(page, { type: "script", category: "nope", tag: "__proto__", anytype: "2", page: "7" });
  await expect(heading(page)).toHaveText("Усі плагіни: 3");
  await expect(page.locator("#chips")).toBeEmpty();
});

test("the type from the query can be removed, and the link remembers it", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  await page.getByRole("button", { name: removeFromQuery }).click();
  await expect(page.getByRole("button", { name: removeFromQuery })).toBeHidden();
  await expect(heading(page)).toBeFocused();
  expect(parameters(page)).toEqual([`q=${CODE_REVIEW}`, "anytype=1"]);

  await page.reload();
  await expect(filter(page, "Скіл")).not.toBeChecked();

  await field(page).fill("агент для рев'ю");
  await expect(filter(page, "Агент")).toBeChecked();
  await expect.poll(() => parameters(page)).toEqual(["q=агент для рев'ю"]);
});

test("the checkbox of the type from the query removes it too", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  await filter(page, "Скіл").uncheck();
  await expect(page.getByRole("button", { name: removeFromQuery })).toBeHidden();
  expect(parameters(page)).toContain("anytype=1");
});

test("a type set by hand replaces the type from the query", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  await filter(page, "Агент").check();
  await expect(filter(page, "Скіл")).not.toBeChecked();
  await expect(page.getByRole("button", { name: removeFromQuery })).toBeHidden();
  await page.getByRole("button", { name: "Зняти фільтр: Агент" }).click();
  await expect(filter(page, "Скіл")).toBeChecked();
});

test("the other language opens with the same state", async ({ page }) => {
  await openSearch(page, { q: "review", type: "agent" });
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/\?q=review&type=agent$/);
  await expect(names(page)).toHaveText(["reviewer", "team:security-reviewer"]);
});

test("filters work from the keyboard and keep the focus", async ({ page }) => {
  await openSearch(page);
  await filter(page, "Агент").focus();
  await page.keyboard.press("Space");
  await expect(filter(page, "Агент")).toBeChecked();
  await expect(filter(page, "Агент")).toBeFocused();
});

test("on a narrow screen filters open in a dialog", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openSearch(page);
  await expect(filter(page, "Агент")).toBeHidden();

  // With the keyboard: Safari on macOS does not give the focus to a button after a click.
  await page.getByRole("button", { name: "Фільтри" }).press("Enter");
  const dialog = page.getByRole("dialog", { name: "Фільтри" });
  await dialog.getByRole("checkbox", { name: "Агент" }).check();
  await expect(dialog.getByRole("button", { name: "Показати: 2" })).toBeVisible();
  await expectAccessible(page);
  await expectNoSideScroll(page);

  await dialog.getByRole("button", { name: "Показати: 2" }).click();
  await expect(dialog).toBeHidden();
  await expect(cards(page)).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Фільтри: 1" })).toBeFocused();

  await page.getByRole("button", { name: "Фільтри: 1" }).click();
  await dialog.getByRole("button", { name: "Зняти фільтри" }).click();
  await expect(dialog.getByRole("button", { name: "Показати: 3" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  // The form returns to its place when the screen gets wide.
  await page.getByRole("button", { name: "Фільтри" }).click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(dialog).toBeHidden();
  await expect(filter(page, "Агент")).toBeVisible();
});

test("a long list of values is short until the user asks for all", async ({ page }) => {
  await page.goto(`${SITES.manyFilters.url}uk/?category=testing`);
  await expect(heading(page)).toHaveText("Знайдено: 1");
  const group = page.getByRole("group", { name: "Категорія" });
  const values = group.getByRole("checkbox");

  // The selected value comes first.
  await expect(values).toHaveCount(8);
  await expect(values.first()).toHaveAccessibleName("testing");
  await expectAccessible(page);

  await group.getByRole("button", { name: "Показати всі: 12" }).click();
  await expect(values).toHaveCount(12);
  await expect(values.first()).toHaveAccessibleName("data");
  await filter(page, "security").check();
  await expect(heading(page)).toHaveText("Знайдено: 2");

  await group.getByRole("button", { name: "Згорнути" }).click();
  await expect(values).toHaveCount(8);
  await expect(filter(page, "security")).toBeChecked();
});
