import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoSideScroll, field, filter, heading, names, openSearch, parameters } from "./helpers.ts";
import { SITES } from "./sites.ts";

const NOTHING = "переклад субтитрів";

for (const [lang, title, link] of [
  ["uk", "Плагінів ще немає", "Відкрити репозиторій на GitHub"],
  ["en", "No plugins yet", "Open the repository on GitHub"],
] as const) {
  test(`an empty catalog explains itself: ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${SITES.empty.url}${lang}/`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.getByRole("link", { name: link })).toHaveAttribute("href", "https://github.com/sidor91/sidor-ai-marketplace");
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expectAccessible(page);
    await expectNoSideScroll(page);
  });
}

test("the user can clear the filters when nothing is found", async ({ page }) => {
  await openSearch(page, { q: "review", type: "agent", category: "deploy" });
  await expect(heading(page)).toHaveText("Нічого не знайдено");
  await expect(page.getByText("за запитом «review» з вибраними фільтрами")).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("button", { name: "Зняти фільтри" }).click();
  await expect(names(page).first()).toBeVisible();
  await expect(heading(page)).toBeFocused();
  expect(parameters(page)).toEqual(["q=review"]);
});

test("without a query the text is about the filters only", async ({ page }) => {
  await openSearch(page, { category: "deploy", tag: "git" });
  await expect(page.getByText("немає нічого з таким поєднанням фільтрів")).toBeVisible();
  await expect(page.getByText("за запитом")).toHaveCount(0);
  await expect(page.getByText("Ваш запит")).toHaveCount(0);
});

test("the query gets to GitHub only after a click", async ({ page, context }) => {
  const requests: string[] = [];
  await context.route(/^https?:\/\/(?!localhost)/, (route) => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: "text/html", body: "GitHub" });
  });
  page.on("request", (request) => requests.push(request.url()));

  await openSearch(page);
  requests.length = 0;
  await field(page).fill(NOTHING);
  await filter(page, "quality").check();
  await expect(heading(page)).toHaveText("Нічого не знайдено");
  const link = page.getByRole("link", { name: "Запропонувати артефакт" });
  await link.hover();
  await expect.poll(() => parameters(page)).toEqual([`q=${NOTHING}`, "category=quality"]);
  expect(requests).toEqual([]);

  const [issue] = await Promise.all([context.waitForEvent("page"), link.click()]);
  await issue.waitForLoadState();
  const url = new URL(issue.url());
  expect(`${url.origin}${url.pathname}`).toBe("https://github.com/sidor91/sidor-ai-marketplace/issues/new");
  expect(url.searchParams.get("title")).toBe(`Пропозиція артефакту: ${NOTHING}`);
  expect(url.searchParams.get("body")).toContain(`> ${NOTHING}`);
  expect(url.searchParams.get("body")).toContain("Вибрані фільтри: quality");
});
