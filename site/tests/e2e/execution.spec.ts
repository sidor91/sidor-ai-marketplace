import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { cards, CODE_REVIEW, expectAccessible, expectNoSideScroll, openSearch } from "./helpers.ts";
import { SITES } from "./sites.ts";

const TITLE = "Що виконується на вашій машині";
const NOTHING =
  "Хуків, серверів і команд, що запускаються автоматично, не знайдено. Claude може виконувати команди за інструкціями плагіна.";

const block = (page: Page, title = TITLE): Locator => page.getByRole("region", { name: title });
/** The items of one group of the block. */
const items = (page: Page, group: string, title = TITLE): Locator =>
  block(page, title)
    .locator(".execution-group")
    .filter({ has: page.getByRole("heading", { name: group, exact: true }) })
    .getByRole("listitem");

async function openPlugin(page: Page, plugin: string, lang = "uk", site = SITES.full): Promise<void> {
  await page.goto(`${site.url}${lang}/plugins/${plugin}/`);
}

function filesIn(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name));
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the block has every group", async ({ page }) => {
    await openPlugin(page, "review-tools");
    await expect(block(page).getByRole("heading", { level: 3 })).toHaveText([
      "Хуки",
      "MCP-сервери",
      "Команди оболонки в скілах і командах",
      "Інструменти, дозволені без запиту",
      "Інструменти агентів",
      "Інше",
    ]);
    await expect(items(page, "Хуки")).toHaveText([
      /^\s*PreToolUse, інструмент Bash, лише для Bash\(git push \*\)\s+команда \$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/no-force-push\.sh\s*$/,
      /PreToolUse, інструмент Bash\s+запит на адресу https:\/\/…:…@audit\.example\.com\/hook\?key=…\s+заголовки: Authorization\s+змінні: AUDIT_TOKEN/,
      /PreToolUse, інструмент Bash\s+виклик інструмента check_command сервера plugin:review-tools:linter/,
      /SessionStart\s+команда echo review-tools is ready/,
      /SessionStart\s+запит до моделі Claude/,
      /SessionStart\s+перевірка субагентом/,
      /PreToolUse, інструмент Bash\s+команда \$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/check-branch\.sh/,
      /PostToolUse, інструмент Write\|Edit\s+діє після запуску code-review\s+команда echo the review does not change files/,
    ], { useInnerText: true });
    await expect(items(page, "MCP-сервери")).toHaveText([
      /linter, запускається командою npx -y @example\/linter-mcp --report https:\/\/…@lint\.example\.com\/\?key=…\s+змінні: LINTER_TOKEN/,
      /tracker, адреса https:\/\/…:…@tracker\.example\.com\/mcp\?key=…\s+заголовки: Authorization\s+заголовки створює команда \$\{CLAUDE_PLUGIN_ROOT\}\/scripts\/tracker-headers\.sh/,
    ], { useInnerText: true });
    await expect(items(page, "Команди оболонки в скілах і командах")).toHaveText([
      "git branch --show-current у changelog",
      /git log --oneline -20\s+git status --short у changelog/,
    ], { useInnerText: true });
    await expect(items(page, "Інструменти, дозволені без запиту")).toHaveText([
      "Read, Grep у code-review",
      "Bash(git log *), Bash(git branch *) у changelog",
    ], { useInnerText: true });
    await expect(items(page, "Інструменти агентів")).toHaveText([
      /reviewer: Read, Grep, Bash\s+заборонено: Write, Edit/,
      "team:security-reviewer: успадковує всі доступні",
    ], { useInnerText: true });
    await expect(items(page, "Інше")).toHaveText([
      "Модуль, який Claude Code завантажує в себе: hooks/register.js",
      /LSP-сервер shell, запускається командою bash-language-server start\s+змінні: SHELL_LINT_TOKEN/,
      "Фоновий монітор ci-log, запускається командою tail -F ./logs/ci.log",
      /Фоновий монітор review-queue, запускається командою .*poll-reviews\.sh\s+діє після запуску code-review/,
      "Workflow: workflows/review-all.js",
      /Рядок стану субагентів створює команда .*status-line\.sh/,
      "Файл, який Claude може запустити за назвою: bin/review-report",
    ], { useInnerText: true });
    // Claude Code ignores these fields of plugin agents.
    await expect(block(page)).not.toContainText(/ignored|bypassPermissions/);
  });

  test("a plugin that runs nothing says so", async ({ page }) => {
    await openPlugin(page, "test-tools");
    await expect(block(page).getByRole("paragraph")).toHaveText([NOTHING]);
    await expect(block(page).getByRole("heading", { level: 3 })).toHaveCount(0);
  });

  test("an external plugin says that its files were not read", async ({ page }) => {
    await openPlugin(page, "remote-tools");
    await expect(block(page)).toContainText("Зовнішнє джерело, вміст не проаналізовано");
    await expect(block(page)).not.toContainText(NOTHING);
    await expect(block(page).getByRole("heading", { level: 3 })).toHaveCount(0);
  });
});

test("the panel of a card leads to the block", async ({ page }) => {
  await openSearch(page, { q: CODE_REVIEW });
  await cards(page).first().getByRole("button").first().click();
  await page.locator("#install-panel").getByRole("link", { name: TITLE }).click();
  await expect(page).toHaveURL(/\/uk\/plugins\/review-tools\/#execution$/);
  await expect(block(page).getByRole("heading", { name: TITLE })).toBeInViewport();
});

test("no secret gets into any file of the site", () => {
  const secrets = (dir: string): Set<string> =>
    new Set(filesIn(dir).flatMap((file) => readFileSync(file, "utf8").match(/FIXTURE_SECRET_[A-Z]+/g) ?? []));
  expect([...secrets(SITES.full.fixture)].sort()).toEqual([
    "FIXTURE_SECRET_ENV",
    "FIXTURE_SECRET_HEADER",
    "FIXTURE_SECRET_LOGIN",
    "FIXTURE_SECRET_LSP",
    "FIXTURE_SECRET_PASSWORD",
    "FIXTURE_SECRET_QUERY",
  ]);
  expect(filesIn(SITES.full.outDir).length).toBeGreaterThan(10);
  expect([...secrets(SITES.full.outDir)]).toEqual([]);
});

test("what the plugin declares is shown only as text", async ({ page }) => {
  await openPlugin(page, "hostile-tools", "uk", SITES.hostile);
  await expect(block(page)).toContainText("window.ran");
  await expect(block(page).locator("img, script")).toHaveCount(0);
  await expect(items(page, "Хуки").nth(1)).toContainText("echo \\u{202e}gnp.exe");
  await expect(items(page, "Хуки").nth(2)).toHaveText(/^PostToolUse, будь-який інструмент/);
  await expect(items(page, "Хуки").nth(3)).toHaveText(/^SessionStart, умова startup/);
  await page.waitForLoadState("load");
  expect(await page.evaluate(() => (window as unknown as { ran?: string[] }).ran ?? [])).toEqual([]);
  await expectNoSideScroll(page);
});

for (const [lang, title] of [["uk", TITLE], ["en", "What runs on your machine"]] as const) {
  for (const width of [320, 1280]) {
    test(`the block is accessible: ${lang}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const plugin of ["review-tools", "test-tools", "remote-tools"]) {
        await openPlugin(page, plugin, lang);
        await expect(block(page, title)).toBeVisible();
        await expectAccessible(page);
        await expectNoSideScroll(page);
      }
    });
  }
}
