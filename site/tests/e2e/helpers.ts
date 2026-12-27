import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { SITES } from "./sites.ts";

export const CODE_REVIEW = "мені треба скіл для рев'ю коду";

export async function openSearch(page: Page, parameters: Record<string, string> = {}, lang = "uk"): Promise<void> {
  await page.goto(`${SITES.full.url}${lang}/?${new URLSearchParams(parameters)}`);
  await expect(page.locator("#results")).toHaveAttribute("aria-busy", "false");
}

export const field = (page: Page): Locator => page.getByRole("searchbox");
export const heading = (page: Page): Locator => page.locator("#results-title");
export const cards = (page: Page): Locator => page.getByRole("article");
export const names = (page: Page): Locator => cards(page).getByRole("heading");
export const filter = (page: Page, name: string): Locator => page.getByRole("checkbox", { name });

/** The parameters in the address of the page. */
export const parameters = (page: Page): string[] => [...new URL(page.url()).searchParams].map((pair) => pair.join("="));

/** Checks the page against WCAG 2.2, levels A and AA. */
export async function expectAccessible(page: Page): Promise<void> {
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map(({ id, nodes }) => ({ id, nodes: nodes.map((node) => node.html) })), colorScheme).toEqual([]);
  }
}

export async function expectNoSideScroll(page: Page): Promise<void> {
  const [content, screen] = await page.evaluate(() => [
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth,
  ]);
  expect(content).toBe(screen);
}
