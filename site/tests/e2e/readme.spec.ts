import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { expectAccessible, expectNoSideScroll } from "./helpers.ts";
import { SITES } from "./sites.ts";

const REPOSITORY = "https://github.com/sidor91/sidor-ai-marketplace";
const HOSTILE_README = `${SITES.hostile.fixture}/plugins/hostile-tools/README.md`;

async function openPlugin(page: Page, plugin: string, lang = "uk"): Promise<void> {
  const site = plugin === "hostile-tools" ? SITES.hostile : SITES.full;
  await page.goto(`${site.url}${lang}/plugins/${plugin}/`);
}

/** Names of the attacks that worked: each adds its own to `window.ran`. */
const attacks = (page: Page): Promise<string[]> =>
  page.evaluate(() => (window as unknown as { ran?: string[] }).ran ?? []);

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the README is the last section of the page", async ({ page }) => {
    await openPlugin(page, "review-tools");
    await expect(page.locator(".plugin-sections > section").last()).toHaveId("readme");
    const readme = page.locator("#readme");
    await expect(readme.getByRole("heading")).toHaveText(["README", "Usage", "Settings", "Report", "Footnotes"]);
    await expect(readme.getByText("Skills, agents and commands that help a team")).toBeVisible();
    await expect(readme.getByRole("cell", { name: "LINTER_TOKEN" })).toBeVisible();

    await page.getByRole("navigation", { name: "Розділи сторінки" }).getByRole("link", { name: "README" }).click();
    await expect(readme.getByRole("heading", { name: "README" })).toBeInViewport();
  });

  test("links lead to files on GitHub and to places in the README", async ({ page }) => {
    await openPlugin(page, "review-tools");
    const link = (name: string) => page.locator("#readme").getByRole("link", { name, exact: true });
    const file = (kind: string, path: string) => new RegExp(`^${REPOSITORY}/${kind}/[\\da-f]{40}/${path}$`);
    await expect(link("review checklist")).toHaveAttribute("href", file("blob", "plugins/review-tools/docs/checklist\\.md"));
    await expect(link("all commands")).toHaveAttribute("href", file("tree", "plugins/review-tools/commands"));
    await expect(link("marketplace")).toHaveAttribute("href", file("blob", "\\.claude-plugin/marketplace\\.json"));

    await page.getByText("How severity is chosen").click();
    await link("settings").click();
    await expect(page.locator(":target")).toHaveText("Settings");
    await expect(page.locator(":target")).toBeInViewport();
    await link("back to the top").click();
    await expect(page.locator(":target")).toHaveId("readme");
    await link("1").click();
    await expect(page.locator(":target")).toContainText("Planned");
  });
});

test("the images of the plugin are shown", async ({ page }) => {
  await openPlugin(page, "review-tools");
  for (const [name, width] of [["The order of the work", 360], ["Findings of a review as a bar chart", 720]] as const) {
    const image = page.getByRole("img", { name });
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBe(width);
  }
});

test("without a README there is no section", async ({ page }) => {
  for (const plugin of ["test-tools", "remote-tools"]) {
    await openPlugin(page, plugin);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(plugin);
    await expect(page.locator("#readme")).toHaveCount(0);
    await expect(page.getByText("README")).toHaveCount(0);
  }
});

test.describe("a hostile README", () => {
  test("runs code when nothing cleans it", async ({ page }) => {
    // Shows that the next test would notice an attack.
    // An empty answer keeps the page open when <meta http-equiv="refresh"> tries to leave it.
    await page.route("https://tracker.example/**", (route) => route.fulfill({ status: 204 }));
    await openPlugin(page, "hostile-tools");
    await page.setContent(readFileSync(HOSTILE_README, "utf8"));
    await expect.poll(() => attacks(page)).toEqual(expect.arrayContaining(["script", "onerror", "inline svg", "ontoggle"]));
    await page.getByText("html link", { exact: true }).dispatchEvent("click");
    await expect.poll(() => attacks(page)).toEqual(expect.arrayContaining(["onclick", "html link"]));
  });

  test("does not run code and does not call other sites", async ({ page }) => {
    const hosts = new Set<string>();
    page.on("request", (request) => {
      if (!request.url().startsWith("data:")) hosts.add(new URL(request.url()).host);
    });
    const popups: Page[] = [];
    page.on("popup", (popup) => popups.push(popup));

    await openPlugin(page, "hostile-tools");
    const address = page.url();
    const readme = page.locator("#readme");
    for (const image of await readme.getByRole("img").all()) await image.scrollIntoViewIfNeeded();
    for (const name of ["markdown link", "encoded link", "data link", "html link", "split link", "vbscript link"]) {
      const link = readme.getByText(name, { exact: true });
      await link.hover();
      await link.click();
    }
    await readme.getByText("Details", { exact: true }).click();
    await page.waitForLoadState("networkidle");

    expect(await attacks(page)).toEqual([]);
    expect(page.url()).toBe(address);
    expect(popups).toEqual([]);
    expect([...hosts]).toEqual([new URL(address).host]);
    await expect(page.locator("script, style, iframe, object, embed, form, input, button, svg, base, [style]").and(readme.locator("*"))).toHaveCount(0);
    await expect(readme.getByText("The last paragraph.")).toBeVisible();
  });

  test("does not take the anchors of the page", async ({ page }) => {
    await openPlugin(page, "hostile-tools");
    const ids = await page.locator("[id]").evaluateAll((all) => all.map(({ id }) => id));
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    await expect(page.locator("#components").getByRole("heading", { level: 2 })).toHaveText("Компоненти");
    await expect(page.locator("#skill-demo")).toContainText("A component whose anchor the README tries to take.");
    // An anchor also leads to <a name>, if no element has such an id.
    await expect(page.locator('[name="skill-demo"], [name="components"]')).toHaveCount(0);
  });
});

for (const lang of ["uk", "en"]) {
  for (const width of [320, 1280]) {
    test(`the README is accessible: ${lang}, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const plugin of ["review-tools", "hostile-tools"]) {
        await openPlugin(page, plugin, lang);
        await page.locator("#readme details").evaluateAll((all) => all.forEach((details) => details.setAttribute("open", "")));
        await expectAccessible(page);
        await expectNoSideScroll(page);
      }
    });
  }
}

test("on a narrow screen a wide table and long code scroll from the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPlugin(page, "review-tools");
  for (const wide of [page.getByRole("group", { name: "Settings" }), page.locator("#readme pre")]) {
    await wide.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => wide.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  }
});
