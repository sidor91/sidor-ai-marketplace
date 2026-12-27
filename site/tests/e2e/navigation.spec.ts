import { expect, type Page, test } from "@playwright/test";
import { cards, expectAccessible, expectNoSideScroll, field, openSearch } from "./helpers.ts";
import { SITES } from "./sites.ts";

const { url } = SITES.full;
const other = (page: Page) => page.getByRole("navigation", { name: /^(Мова|Language)$/ }).getByRole("link");

for (const [locale, lang] of [["uk-UA", "uk"], ["en-GB", "en"], ["de-DE", "en"]] as const) {
  test.describe(`a browser in ${locale}`, () => {
    test.use({ locale });

    test(`opens the site in ${lang}`, async ({ page }) => {
      await page.goto(`${url}${lang}/bundle/`);
      await page.goto(url);
      await expect(page).toHaveURL(`${url}${lang}/`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await page.goBack();
      await expect(page).toHaveURL(`${url}${lang}/bundle/`);
    });

    test(`shows an unknown address outside the languages in ${lang}`, async ({ page }) => {
      await page.goto(`${url}gone/`);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(lang === "uk" ? "Сторінку не знайдено" : "Page not found");
    });
  });
}

test("the start page keeps the query", async ({ page }) => {
  await page.goto(`${url}?q=review#results-title`);
  await expect(page).toHaveURL(/\/en\/\?q=review#results-title$/);
});

test("the other language keeps the query that is being typed", async ({ page }) => {
  await openSearch(page, { category: "quality", tag: "review" });
  await field(page).fill("рев'ю & <b>");
  await other(page).click();
  await expect(page).toHaveURL(/\/en\/\?/);
  await expect(field(page)).toHaveValue("рев'ю & <b>");
  await expect(page.getByRole("checkbox", { name: "quality" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "review" })).toBeChecked();

  await page.goBack();
  await page.goBack();
  await expect(cards(page).first()).toBeVisible();
  await expect(other(page)).toHaveAttribute("href", /\/en\/\?category=quality&tag=review$/);
});

test("the other language keeps the place on the page", async ({ page }) => {
  await page.goto(`${url}uk/plugins/review-tools/`);
  await page.getByRole("link", { name: "Компоненти" }).click();
  await other(page).click();
  await expect(page).toHaveURL(/\/en\/plugins\/review-tools\/#components$/);

  await page.goto(`${url}en/plugins/review-tools/#agent-team/security`);
  await other(page).click();
  await expect(page).toHaveURL(/\/uk\/plugins\/review-tools\/#agent-team\/security$/);
  await expect(page.locator(":target")).toContainText("Ви перейшли сюди з картки");
});

test("the other language keeps the bundle from the link", async ({ page }) => {
  await page.goto(`${url}uk/bundle/?p=review-tools,test-tools#settings`);
  await other(page).click();
  await expect(page).toHaveURL(/\/en\/bundle\/\?p=review-tools,test-tools#settings$/);
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["review-tools", "test-tools"]);
  await page.getByRole("button", { name: "Save as mine" }).click();
  await other(page).click();
  await expect(page).toHaveURL(/\/uk\/bundle\/$/);
  await expect(page.getByRole("heading", { name: "Плагіни: 2" })).toBeVisible();
});

for (const path of ["uk/gone/", "uk/plugins/gone/", "uk/plugins/review-tools/gone/deep/page.html"]) {
  test(`an unknown address leads to the search: ${path}`, async ({ page }) => {
    const failed: string[] = [];
    page.on("response", (response) => {
      if (response.status() >= 400) failed.push(response.url());
    });
    const response = await page.goto(`${url}${path}`);
    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle("Сторінку не знайдено | sidor-ai");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Сторінку не знайдено");
    // Styles and scripts come from the same addresses at any path.
    await expect(page.getByRole("banner")).toHaveCSS("border-bottom-style", "solid");
    expect(failed).toEqual([`${url}${path}`]);
    await page.getByRole("link", { name: "Перейти до пошуку" }).click();
    await expect(page).toHaveURL(`${url}uk/`);
    await expect(cards(page).first()).toBeVisible();
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the start page and 404 have links to both languages", async ({ page }) => {
    await page.goto(url);
    await expect(page.getByRole("main").getByRole("link")).toHaveText(["Українська", "English"]);
    await page.goto(`${url}en/plugins/gone/`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(["Сторінку не знайдено", "Page not found"]);
    const links = page.getByRole("main").getByRole("link");
    await expect(links.first()).toHaveAttribute("href", "/sidor-ai-marketplace/uk/");
    await links.last().click();
    await expect(page).toHaveURL(`${url}en/`);
  });
});

for (const width of [320, 1280]) {
  test(`the start page and 404 are accessible: ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 640 });
    for (const lang of ["uk", "en"]) {
      await page.goto(`${url}${lang}/gone/`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expectAccessible(page);
      await expectNoSideScroll(page);
    }
    // The start page without its script, which would open another page.
    await page.route("**/*.js", (route) => route.abort());
    await page.route(url, async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace(/<script[^]*?<\/script>/g, "") });
    });
    await page.goto(url);
    await expect(page.getByRole("main").getByRole("link")).toHaveCount(2);
    await expectAccessible(page);
    await expectNoSideScroll(page);
  });
}
