import { expect, type Locator, type Page, test } from "@playwright/test";
import { cards, expectAccessible, expectNoSideScroll, replaceClipboard } from "./helpers.ts";
import { SITES } from "./sites.ts";

const { url } = SITES.dependencies;
const NOTHING_OWN = "У самому плагіні хуків, серверів і команд, що запускаються автоматично, не знайдено.";
const NOTHING = "Хуків, серверів і команд, що запускаються автоматично, не знайдено.";

const installSection = (page: Page): Locator => page.locator("#install");
const listAfter = (page: Page, name: string): Locator =>
  installSection(page).locator(".install-with").filter({ has: page.getByRole("heading", { name }) }).getByRole("listitem");
const block = (page: Page): Locator => page.getByRole("region", { name: "Що виконується на вашій машині" });
const added = (page: Page): Locator => page.getByRole("region", { name: /^Також потрібні/ });
const addedItem = (page: Page, name: string): Locator => added(page).getByRole("article", { name, exact: true });
const output = (page: Page, id: string): Locator => page.locator(`[data-output=${id}]`);

const openPlugin = (page: Page, plugin: string, lang = "uk"): Promise<unknown> => page.goto(`${url}${lang}/plugins/${plugin}/`);
const openBundle = (page: Page, query: string, lang = "uk"): Promise<unknown> => page.goto(`${url}${lang}/bundle/${query}`);

async function expectUniqueIds(page: Page): Promise<void> {
  const ids = await page.locator("[id]").evaluateAll((all) => all.map(({ id }) => id));
  expect(new Set(ids).size).toBe(ids.length);
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the page of a plugin names all plugins that are installed with it", async ({ page }) => {
    await openPlugin(page, "team-flow");
    await expect(listAfter(page, "Разом із плагіном встановляться")).toHaveText([
      /^\s*review-agent\s+потрібен для team-flow \(версія \^1\.0\.0\)\s*$/,
      /^\s*shared-rules\s+потрібен для team-flow \(версія >=1\.2\.0 <2\.0\.0\), review-agent \(версія \^1\.0\.0\)\s*$/,
      /^\s*guard-hooks\s+потрібен для review-agent \(будь-яка версія\)\s*$/,
    ], { useInnerText: true });
    await expect(listAfter(page, "Спершу встановіть плагіни з інших маркетплейсів")).toHaveText([
      /^\s*audit-log з маркетплейсу other-market\s+потрібен для team-flow \(версія ~2\.1\.0\)\s*$/,
    ], { useInnerText: true });
    await expect(installSection(page)).toContainText("інакше плагін team-flow не завантажиться");
    // They need no commands of their own.
    await expect(installSection(page).getByRole("code").filter({ visible: true, hasText: "claude plugin install" })).toHaveText([
      "claude plugin install team-flow@fixture-market",
    ]);

    await installSection(page).getByRole("link", { name: "guard-hooks" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("guard-hooks");
    await expect(installSection(page).getByRole("heading", { level: 3 })).toHaveCount(0);
  });

  test("the block says which plugin runs what", async ({ page }) => {
    await openPlugin(page, "team-flow");
    await expect(block(page).getByRole("paragraph").first()).toContainText(NOTHING_OWN);
    await expect(block(page)).toContainText("Йому потрібні плагіни: review-agent, shared-rules, audit-log@other-market, guard-hooks.");
    await expect(block(page).getByRole("heading")).toHaveText([
      "Що виконується на вашій машині",
      "Залежність review-agent",
      "Інструменти агентів",
      "Залежність shared-rules",
      "Залежність audit-log@other-market",
      "Залежність guard-hooks",
      "Хуки",
    ]);
    const part = (name: string): Locator =>
      block(page).locator(".execution-dependency").filter({ has: page.getByRole("heading", { name: `Залежність ${name}` }) });
    await expect(part("shared-rules")).toContainText(NOTHING);
    await expect(part("audit-log@other-market")).toContainText("вміст не проаналізовано");
    await expect(part("guard-hooks")).not.toContainText(NOTHING);
    await expect(block(page).getByRole("listitem").last()).toContainText("${CLAUDE_PLUGIN_ROOT}/guard.sh");
    await expectUniqueIds(page);
  });

  test("a plugin that others need says nothing about them", async ({ page }) => {
    await openPlugin(page, "shared-rules");
    await expect(block(page).getByRole("paragraph")).toHaveText([new RegExp(`^${NOTHING}`)]);
    await expect(block(page)).not.toContainText("Залежність");
  });

  test("plugins that need each other are shown on both pages", async ({ page }) => {
    await openPlugin(page, "ping-tools");
    await expect(listAfter(page, "Разом із плагіном встановляться")).toHaveText([/^\s*pong-tools\s*потрібен для ping-tools/]);
    await openPlugin(page, "pong-tools");
    await expect(listAfter(page, "Разом із плагіном встановляться")).toHaveText([/^\s*ping-tools\s*потрібен для pong-tools/]);
  });

  test("an external plugin has the dependencies of its marketplace entry", async ({ page }) => {
    await openPlugin(page, "remote-kit");
    await expect(listAfter(page, "Разом із плагіном встановляться")).toHaveText([/guard-hooks/]);
    await expect(block(page)).toContainText("чи потрібні йому ще якісь плагіни");
    await expect(block(page)).toContainText("${CLAUDE_PLUGIN_ROOT}/guard.sh");
  });
});

test("the panel of the search page names them next to the command", async ({ page }) => {
  await page.goto(`${url}uk/`);
  const open = (plugin: string): Promise<void> =>
    cards(page).getByRole("button", { name: `Встановити плагін ${plugin}` }).click();
  const panel = page.locator("#install-panel");
  await open("team-flow");
  await expect(panel.getByText("Разом із ним встановляться: review-agent, shared-rules, guard-hooks.")).toBeVisible();
  await expect(panel.getByText("Спершу потрібно встановити з інших маркетплейсів: audit-log@other-market.")).toBeVisible();
  await open("docs-flow");
  await expect(panel.getByText("Разом із ним встановляться: shared-rules, remote-kit, guard-hooks.")).toBeVisible();
  await expect(panel.getByText(/з інших маркетплейсів/).filter({ visible: true })).toHaveCount(0);
  await open("shared-rules");
  await expect(panel.getByText(/Разом із ним/).filter({ visible: true })).toHaveCount(0);
});

test("the bundle shows every needed plugin once", async ({ page }) => {
  await openBundle(page, "?p=team-flow,docs-flow");
  await expect(page.locator("#plugins-title")).toHaveText("Плагіни: 2");
  await expect(added(page).getByRole("heading", { level: 2 })).toHaveText("Також потрібні: 5");
  await expect(added(page).getByRole("heading", { level: 3 })).toHaveText([
    "review-agent",
    "shared-rules",
    "audit-log",
    "guard-hooks",
    "remote-kit",
  ]);
  await expect(addedItem(page, "shared-rules")).toContainText("Потрібен для: team-flow, docs-flow");
  await expect(addedItem(page, "review-agent").getByText("Потрібен для: team-flow", { exact: true })).toBeVisible();
  await expect(addedItem(page, "guard-hooks")).toContainText("${CLAUDE_PLUGIN_ROOT}/guard.sh");
  await expect(addedItem(page, "audit-log")).toContainText("вміст не проаналізовано");
  await expect(added(page).getByRole("button")).toHaveCount(0);
  await expect(page.locator("#plugins").getByRole("article", { name: "team-flow", exact: true })).toContainText(NOTHING_OWN);
  await expectUniqueIds(page);
});

test("the settings have the needed plugins, the commands and the link only the chosen ones", async ({ page }) => {
  const copied = await replaceClipboard(page);
  await openBundle(page, "?p=team-flow,guard-hooks");
  await page.locator("#settings").getByRole("button").click();
  await page.locator("#commands").getByRole("button").click();
  const [settings = "", commands = ""] = await copied();
  expect(Object.keys((JSON.parse(settings) as { enabledPlugins: object }).enabledPlugins)).toEqual([
    "team-flow@fixture-market",
    "guard-hooks@fixture-market",
    "review-agent@fixture-market",
    "shared-rules@fixture-market",
  ]);
  expect(commands.split("\n")).toEqual([
    "claude plugin marketplace add sidor91/sidor-ai-marketplace",
    "claude plugin install team-flow@fixture-market --scope project",
    "claude plugin install guard-hooks@fixture-market --scope project",
  ]);
  await expect(output(page, "share")).toHaveText(/\?p=team-flow,guard-hooks$/);
  await expect(page.locator("#settings")).toContainText("без них вибрані не завантажаться");
  await expect(page.locator("#commands")).toContainText("Спершу підключіть інші маркетплейси");
  await expect(page.locator("#commands .notice")).toContainText("audit-log@other-market");
});

test("a plugin from another marketplace is not in the settings, even if it is the only needed one", async ({ page }) => {
  await openBundle(page, "?p=team-flow,review-agent,shared-rules,guard-hooks");
  await expect(added(page).getByRole("heading", { level: 3 })).toHaveText(["audit-log"]);
  await expect(output(page, "settings")).not.toContainText("audit-log");
  await expect(page.getByText("теж є у фрагменті")).toBeHidden();
  await expect(page.locator("#commands .notice")).toBeVisible();
});

test("a chosen plugin moves to the needed ones when it is removed", async ({ page }) => {
  await openBundle(page, "?p=review-agent,shared-rules");
  await page.getByRole("button", { name: "Зберегти собі" }).click();
  await expect(added(page).getByRole("heading", { level: 3 })).toHaveText(["guard-hooks"]);
  await expect(page.locator("#commands .notice")).toBeHidden();

  await page.getByRole("button", { name: "Прибрати з набору shared-rules" }).click();
  await expect(page.locator("#plugins-title")).toHaveText("Плагіни: 1");
  await expect(added(page).getByRole("heading", { level: 3 })).toHaveText(["shared-rules", "guard-hooks"]);

  await openBundle(page, "?p=shared-rules");
  await expect(page.locator("#plugins-title")).toHaveText("Плагіни: 1");
  await expect(added(page)).toBeHidden();
  await expect(page.getByRole("link", { name: "Також потрібні" })).toHaveCount(0);
  await expect(page.getByText("теж є у фрагменті")).toBeHidden();
});

for (const lang of ["uk", "en"]) {
  for (const width of [320, 700, 1280]) {
    test(`dependencies are accessible: ${lang}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const plugin of ["team-flow", "remote-kit"]) {
        await openPlugin(page, plugin, lang);
        await expectAccessible(page);
        await expectNoSideScroll(page);
      }
      await openBundle(page, "?p=team-flow,docs-flow", lang);
      await expect(page.locator("#dependencies")).toBeVisible();
      await expectAccessible(page);
      await expectNoSideScroll(page);

      await page.goto(`${url}${lang}/`);
      await cards(page).filter({ hasText: "team-flow" }).getByRole("button").first().click();
      await expect(page.locator("[data-dependencies-of=team-flow]")).toBeVisible();
      await expectAccessible(page);
      await expectNoSideScroll(page);
    });
  }
}
