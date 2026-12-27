import { expect, type Page, test } from "@playwright/test";
import { cards, CODE_REVIEW, expectAccessible, expectNoSideScroll, names, openSearch } from "./helpers.ts";
import { SITES } from "./sites.ts";

const REPOSITORY = "https://github.com/sidor91/sidor-ai-marketplace";

async function openPlugin(page: Page, plugin: string, lang = "uk", anchor = ""): Promise<void> {
  await page.goto(`${SITES.full.url}${lang}/plugins/${plugin}/${anchor}`);
}

/** The value next to a label in the list of facts about the plugin. */
const fact = (page: Page, label: string) =>
  page.locator("dl > div").filter({ has: page.getByText(`${label}:`, { exact: true }) }).getByRole("definition");

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the page has the facts, the examples and the components", async ({ page }) => {
    await openPlugin(page, "review-tools");
    await expect(page).toHaveTitle("review-tools | sidor-ai");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("review-tools");
    await expect(page.getByText("Скіли та агенти для рев'ю коду")).toHaveAttribute("lang", "uk");

    await expect(fact(page, "Категорія").getByRole("link")).toHaveAttribute("href", /\/uk\/\?category=quality$/);
    await expect(fact(page, "Теги")).toHaveText("review, git");
    await expect(fact(page, "Автор")).toHaveText("Fixture Author");
    await expect(fact(page, "Ліцензія")).toHaveText("MIT");
    await expect(fact(page, "Версія")).toHaveText("1.2.0 · список змін");
    await expect(fact(page, "Версія").getByRole("link")).toHaveAttribute(
      "href",
      new RegExp(`^${REPOSITORY}/blob/[\\da-f]{40}/plugins/review-tools/CHANGELOG\\.md$`),
    );
    await expect(fact(page, "Оновлено")).toHaveText(/^\d{1,2} \p{L}+ \d{4} · [\da-f]{7}$/u);
    await expect(fact(page, "Код").getByRole("link")).toHaveAttribute(
      "href",
      new RegExp(`^${REPOSITORY}/tree/[\\da-f]{40}/plugins/review-tools$`),
    );

    await expect(page.locator("#examples").getByRole("listitem")).toHaveText(["«Зроби рев'ю моїх змін»"]);
    await expect(page.locator("#components").getByRole("heading", { level: 3 })).toHaveText([
      "Скіли: 2",
      "Агенти: 2",
      "Команди: 2",
      "Хуки: 3",
      "MCP-сервери: 2",
    ]);
    const skill = page.locator("#skill-code-review");
    await expect(skill).toContainText("Перевіряє зміни перед мержем");
    await expect(skill.getByRole("link", { name: "skills/code-review/SKILL.md" })).toHaveAttribute(
      "href",
      new RegExp(`^${REPOSITORY}/blob/[\\da-f]{40}/plugins/review-tools/skills/code-review/SKILL\\.md$`),
    );
  });

  test("the link to a component marks it", async ({ page }) => {
    await openPlugin(page, "review-tools");
    const note = page.locator("#skill-code-review").getByText("Ви перейшли сюди з картки");
    await expect(note).toBeHidden();
    await page.goto(`${page.url()}#skill-code-review`);
    await expect(note).toBeVisible();
    await expect(page.getByText("Ви перейшли сюди з картки").filter({ visible: true })).toHaveCount(1);
  });
});

test("the card of a component leads to its place on the page", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  await names(page).first().getByRole("link", { name: "code-review" }).click();
  await expect(page).toHaveURL(/\/uk\/plugins\/review-tools\/#skill-code-review$/);
  await expect(page.locator("#skill-code-review")).toBeInViewport();
  await expect(page.locator("#skill-code-review")).toContainText("Ви перейшли сюди з картки");

  await page.goBack();
  await expect(names(page).first()).toHaveText("code-review");
});

test("every card leads to a place that exists", async ({ page }) => {
  await openSearch(page, {}, "en");
  for (const type of ["Plugin", "Skill", "Agent", "Command", "Hook", "MCP server"]) {
    await page.getByRole("checkbox", { name: type }).check();
  }
  await expect(cards(page)).toHaveCount(15);
  const links = await names(page).getByRole("link").evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
  expect(new Set(links).size).toBe(15);

  for (const link of links) {
    const response = await page.goto(link);
    // Null: only the part after "#" is different, so the page stays.
    if (response) expect(response.status(), link).toBe(200);
    await expect(page.locator(":target"), link).toHaveCount(new URL(link).hash ? 1 : 0);
  }
});

test("the card of a component also leads to its plugin", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  await cards(page).first().getByRole("link", { name: "review-tools" }).click();
  await expect(page).toHaveURL(/\/uk\/plugins\/review-tools\/$/);
});

test("a version without a changelog has no link, and without a version there is no line", async ({ page }) => {
  await openPlugin(page, "test-tools");
  await expect(fact(page, "Версія")).toHaveText("0.1.0");
  await expect(fact(page, "Версія").getByRole("link")).toHaveCount(0);
  await openPlugin(page, "remote-tools");
  await expect(page.getByText("Версія:")).toHaveCount(0);
});

test("an external plugin explains why it has no components", async ({ page }) => {
  await openPlugin(page, "remote-tools");
  await expect(page.getByRole("heading", { name: "Зовнішнє джерело, вміст не проаналізовано" })).toBeVisible();
  await expect(page.getByText("каталог його не завантажує")).toBeVisible();
  await expect(fact(page, "Джерело").getByRole("link", { name: "example/remote-tools" })).toHaveAttribute(
    "href",
    "https://github.com/example/remote-tools",
  );
  await expect(page.getByText("Код:")).toHaveCount(0);
  await expect(page.locator("#components")).toHaveCount(0);
});

test("the other language opens the same plugin", async ({ page }) => {
  await openPlugin(page, "review-tools");
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en\/plugins\/review-tools\/$/);
  await expect(page.locator("#examples").getByRole("listitem")).toHaveText(["“Review my changes”"]);
  await expect(fact(page, "Version")).toHaveText("1.2.0 · changelog");
  await expect(fact(page, "Updated")).toHaveText(/^\p{L}+ \d{1,2}, \d{4} · [\da-f]{7}$/u);
  await expect(page.locator("#skill-code-review")).toContainText("Reviews a diff for correctness bugs.");
});

test("on a narrow screen the sections of the page are folded", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPlugin(page, "review-tools");
  const components = page.getByRole("navigation", { name: "Розділи сторінки" }).getByRole("link", { name: "Компоненти" });
  await expect(components).toHaveCount(0);
  await page.getByText("Розділи сторінки").click();
  await expectAccessible(page);
  await components.click();
  await expect(page).toHaveURL(/#components$/);
});

for (const lang of ["uk", "en"]) {
  for (const width of [320, 700, 1280]) {
    test(`the page is accessible: ${lang}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const plugin of ["review-tools", "test-tools", "remote-tools"]) {
        await openPlugin(page, plugin, lang);
        await expectAccessible(page);
        await expectNoSideScroll(page);
      }
      await openPlugin(page, "review-tools", lang, "#agent-team/security");
      await expectAccessible(page);
    });
  }
}
