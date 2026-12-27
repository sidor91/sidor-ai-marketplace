import { expect, type Locator, type Page, test } from "@playwright/test";
import { cards, CODE_REVIEW, expectAccessible, expectNoSideScroll, field, openSearch } from "./helpers.ts";
import { SITES } from "./sites.ts";

const ADD = "claude plugin marketplace add sidor91/sidor-ai-marketplace";
const INSTALL = "claude plugin install review-tools@fixture-market";
const BUTTON = "Встановити плагін review-tools";

/** Every browser protects the clipboard in its own way, so the tests replace it and read what was written. */
async function replaceClipboard(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const copied: string[] = [];
    Object.assign(window, { copied });
    const writeText = (text: string): Promise<void> => Promise.resolve(void copied.push(text));
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  });
  return () => page.evaluate(() => (window as unknown as { copied: string[] }).copied);
}

const removeClipboard = (page: Page): Promise<unknown> =>
  page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }));

const panel = (page: Page): Locator => page.getByRole("region", { name: BUTTON });
const copyButtons = (parent: Locator): Locator => parent.getByRole("button", { name: /^(Копіювати|Скопійовано)/ });
const installSection = (page: Page): Locator => page.locator("#install");
const selection = (page: Page): Promise<string> => page.evaluate(() => String(getSelection()));

async function openPlugin(page: Page, plugin = "review-tools", lang = "uk"): Promise<void> {
  await page.goto(`${SITES.full.url}${lang}/plugins/${plugin}/`);
}

test("the card of a skill copies the command that installs its plugin", async ({ page }) => {
  const copied = await replaceClipboard(page);
  await openSearch(page, { q: CODE_REVIEW });
  await cards(page).first().getByRole("button", { name: BUTTON }).click();
  await expect(panel(page)).toBeFocused();
  await expect(panel(page)).toContainText("Скіл code-review встановлюється разом з усім плагіном.");

  await copyButtons(panel(page)).nth(1).click();
  await expect(copyButtons(panel(page)).nth(1)).toHaveAccessibleName(/^Скопійовано [12]\. /);
  await expect(copyButtons(panel(page)).nth(0)).toHaveAccessibleName(/^Копіювати [12]\. /);
  await expect(panel(page).getByRole("status")).toHaveText("Скопійовано");
  expect(await copied()).toEqual([INSTALL]);

  await copyButtons(panel(page)).nth(0).click();
  await expect(copyButtons(panel(page)).nth(1)).toHaveAccessibleName(/^Копіювати [12]\. /);
  await expect(panel(page).getByRole("status")).toHaveText("Скопійовано");
  expect(await copied()).toEqual([INSTALL, ADD]);
});

test("the panel gives the focus back to the button", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  const button = cards(page).nth(1).getByRole("button", { name: BUTTON });
  await button.scrollIntoViewIfNeeded();
  const place = await button.boundingBox();

  await button.click();
  await expect(panel(page)).toBeInViewport({ ratio: 1 });
  expect(await button.boundingBox()).toEqual(place);
  await page.keyboard.press("Escape");
  await expect(panel(page)).toBeHidden();
  await expect(button).toBeFocused();

  await page.keyboard.press("Enter");
  await panel(page).getByRole("button", { name: "Закрити" }).click();
  await expect(panel(page)).toBeHidden();
  await expect(button).toBeFocused();
});

test("the focus is not lost if the card is gone", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  await cards(page).first().getByRole("button", { name: BUTTON }).click();
  await field(page).fill("tdd");
  await expect(cards(page).first()).toHaveAttribute("data-id", "test-tools/skill/tdd");
  await panel(page).getByRole("button", { name: "Закрити" }).click();
  await expect(page.locator("#results-title")).toBeFocused();
});

test("what has the focus is not behind the panel", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await openSearch(page, { type: "hook" });
  await cards(page).first().getByRole("button").click();
  const last = cards(page).last().getByRole("button");
  await last.focus();
  const [button, over] = [await last.boundingBox(), await panel(page).boundingBox()];
  expect((button?.y ?? 0) + (button?.height ?? 0)).toBeLessThanOrEqual(over?.y ?? 0);
});

test("one panel serves all cards and keeps the chosen place", async ({ page }) => {
  await openSearch(page, {}, "en");
  await cards(page).filter({ hasText: "review-tools" }).getByRole("button", { name: "Install the review-tools plugin" }).click();
  await page.getByText("Claude Code session").click();
  await cards(page).filter({ hasText: "remote-tools" }).getByRole("button", { name: "Install the remote-tools plugin" }).click();
  const region = page.getByRole("region", { name: "Install the remote-tools plugin" });
  await expect(region.getByRole("code").filter({ visible: true })).toHaveText([
    "/plugin marketplace add sidor91/sidor-ai-marketplace",
    "/plugin install remote-tools@fixture-market",
  ]);
  await expect(region.getByText("is installed with the whole plugin")).toHaveCount(0);
});

test("the page of a plugin has the same commands", async ({ page }) => {
  const copied = await replaceClipboard(page);
  await openPlugin(page);
  const commands = installSection(page).getByRole("code").filter({ visible: true });
  await expect(commands).toHaveText([ADD, INSTALL]);
  await copyButtons(installSection(page)).nth(1).click();
  await expect(installSection(page).getByRole("status")).toHaveText("Скопійовано");

  await installSection(page).getByRole("radio", { name: "Термінал" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(commands).toHaveText([
    "/plugin marketplace add sidor91/sidor-ai-marketplace",
    "/plugin install review-tools@fixture-market",
  ]);
  await expect(installSection(page).getByRole("status")).toBeEmpty();
  await copyButtons(installSection(page)).nth(1).click();
  await expect(copyButtons(installSection(page)).nth(1)).toHaveAccessibleName(/^Скопійовано [12]\. /);
  expect(await copied()).toEqual([INSTALL, "/plugin install review-tools@fixture-market"]);
});

test("without the clipboard the command is selected", async ({ page }) => {
  await removeClipboard(page);
  await openPlugin(page);
  const hint = "Буфер обміну недоступний. Команду виділено, скопіюйте її вручну.";
  await copyButtons(installSection(page)).nth(1).click();
  expect(await selection(page)).toBe(INSTALL);
  await expect(installSection(page).getByRole("paragraph").filter({ hasText: hint, visible: true })).toHaveCount(1);
  await expect(installSection(page).getByRole("status")).toHaveText(hint);
  await expectAccessible(page);
});

test("an external plugin is installed with the same commands", async ({ page }) => {
  await openPlugin(page, "remote-tools");
  await expect(installSection(page).getByRole("code").filter({ visible: true })).toHaveText([
    ADD,
    "claude plugin install remote-tools@fixture-market",
  ]);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("both sets of commands can be read", async ({ page }) => {
    await openPlugin(page);
    const commands = installSection(page).getByRole("code").filter({ visible: true });
    await expect(commands).toHaveText([ADD, INSTALL]);
    await expect(copyButtons(installSection(page))).toHaveCount(0);
    await page.getByText("Сесія Claude Code").click();
    await expect(commands.first()).toHaveText(/^\/plugin marketplace add/);
  });
});

for (const lang of ["uk", "en"]) {
  for (const width of [320, 1280]) {
    test(`the panel is accessible: ${lang}, ${width} px`, async ({ page }) => {
      await replaceClipboard(page);
      await page.setViewportSize({ width, height: 700 });
      await openSearch(page, { type: "skill" }, lang);
      await cards(page).first().getByRole("button").click();
      await page.locator("#install-panel [data-copy]").first().click();
      await expect(page.locator("#install-panel").getByRole("status")).not.toBeEmpty();
      await expectAccessible(page);
      await expectNoSideScroll(page);
    });
  }
}
