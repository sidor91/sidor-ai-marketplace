import { mkdirSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { type Readme, readReadmes } from "../../src/indexer/readme.ts";
import { type Files, FULL_FIXTURE, makeMarket, makePlugin } from "../helpers/market.ts";

const HOSTILE_FIXTURE = fileURLToPath(new URL("../fixtures/hostile", import.meta.url));
const GITHUB = "https://github.com/owner/repo";

const read = (root: string): Map<string, Readme> => readReadmes(root, { repo: "owner/repo", commit: "c0ffee" });
const readme = (text: string, files: Files = {}): Readme | undefined =>
  read(makePlugin({}, { "README.md": text, ...files })).get("demo");
const html = (text: string, files: Files = {}): string => readme(text, files)?.html ?? "";
/** The address of the only link in the README. */
const href = (target: string, files: Files = {}): string | undefined =>
  /<a href="([^"]*)">x<\/a>/.exec(html(`# Usage\n\n[x](${target})`, files))?.[1];

describe("readReadmes", () => {
  it("skips plugins without a README and plugins from an external source", () => {
    expect([...read(FULL_FIXTURE).keys()]).toEqual(["review-tools"]);
    expect(read(makeMarket([{ name: "demo", source: { source: "github", repo: "a/b" } }])).size).toBe(0);
  });

  it.each(["", "\n\n", "# Demo\n", "<!-- soon -->", "<script>1</script>"])("skips a README without content: %j", (text) => {
    expect(readme(text)).toBeUndefined();
  });

  it("supports the Markdown of GitHub", () => {
    expect(html("**a** ~~b~~ https://example.com")).toBe(
      '<p><strong>a</strong> <del>b</del> <a href="https://example.com/">https://example.com</a></p>',
    );
    expect(html("- [x] a\n- [ ] b")).toContain("<li><span>☑</span> a</li>\n<li><span>☐</span> b</li>");
    expect(html("| a |\n|--:|\n| 1 |")).toContain('<td align="right">1</td>');
    expect(html("a[^n]\n\n[^n]: b")).toMatch(/<a href="#readme-fn-n" id="readme-fnref-n">1<\/a>[^]*<li id="readme-fn-n">/);
    expect(html("```js\n<b>\n```")).toBe('<pre tabindex="0"><code>&lt;b&gt;\n</code></pre>');
  });
});

describe("headings of a README", () => {
  const outline = (text: string): string[] => [...html(text).matchAll(/<(h\d) id="([^"]*)"/g)].map(([, tag, id]) => `${tag} ${id}`);

  it("go below the title of the section without gaps", () => {
    expect(outline("# A\n## B\n#### C\n## D\n# E")).toEqual(["h3 readme-a", "h4 readme-b", "h5 readme-c", "h4 readme-d", "h3 readme-e"]);
    expect(outline("### A\n# B\n## C")).toEqual(["h3 readme-a", "h3 readme-b", "h4 readme-c"]);
    expect(outline("# A\n## B\n### C\n#### D\n##### E").at(-1)).toBe("h6 readme-e");
  });

  it("do not repeat the name of the plugin", () => {
    expect(outline("# Demo\n\n## Usage")).toEqual(["h3 readme-usage"]);
    expect(outline("Text\n\n# Demo")).toEqual(["h3 readme-demo"]);
    expect(html("# Demo\n\n[x](#demo)")).toBe('<p><a href="#readme">x</a></p>');
  });

  it("have ids that are used once and only by the README", () => {
    expect(outline("# Як це працює?\n# A\n# A\n<h1 id='components'>B</h1>\n<h1 id='components'>C</h1>")).toEqual([
      "h3 readme-як-це-працює",
      "h3 readme-a",
      "h3 readme-a-1",
      "h3 readme-components",
      "h3 readme-c",
    ]);
  });
});

describe("links of a README", () => {
  const files = { "docs/a b.md": "x", "docs/c#d.md": "x" };

  it.each([
    ["docs/a%20b.md", `${GITHUB}/blob/c0ffee/plugins/demo/docs/a%20b.md`],
    ["./docs/a%20b.md?plain=1#part", `${GITHUB}/blob/c0ffee/plugins/demo/docs/a%20b.md#part`],
    ["docs/c%23d.md", `${GITHUB}/blob/c0ffee/plugins/demo/docs/c%23d.md`],
    ["docs/", `${GITHUB}/tree/c0ffee/plugins/demo/docs`],
    ["../../.claude-plugin/marketplace.json", `${GITHUB}/blob/c0ffee/.claude-plugin/marketplace.json`],
    ["/plugins/demo/docs", `${GITHUB}/tree/c0ffee/plugins/demo/docs`],
    ["https://example.com/a?b=c#d", "https://example.com/a?b=c#d"],
    ["//example.com/a", "https://example.com/a"],
    ["mailto:a@example.com", "mailto:a@example.com"],
    ["#usage", "#readme-usage"],
    ["#Usage", "#readme-usage"],
    ["#top", "#readme"],
    ["#", "#readme"],
  ])("%s leads to %s", (target, address) => {
    expect(href(target, files)).toBe(address);
  });

  it.each([
    "docs/missing.md",
    "../../../outside",
    "/../outside",
    "#missing",
    "%E0%A4%A",
    "docs%00",
    "/\\example.com",
    "javascript:alert(1)",
    "&#106;avascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    "data:text/html,x",
    "vbscript:x",
    "file:///etc/passwd",
  ])("%s is only text", (target) => {
    expect(html(`[x](${target})`, files)).toBe("<p><a>x</a></p>");
  });

  it("find the names that the README gives itself", () => {
    expect(html('<a name="n"></a>\n\n[x](#n)')).toContain('<a href="#readme-n">x</a>');
    expect(html("[x](#як-це)\n\n## Як це")).toContain(`<a href="#${encodeURIComponent("readme-як-це")}">x</a>`);
  });
});

describe("images of a README", () => {
  const files = { "docs/a b.png": "one", "b.JPG": "two", "same.png": "one", "c.svg": "<svg/>", "d.html": "x" };

  it("are copied to the site", () => {
    const found = readme("![A](docs/a%20b.png) ![B](./b.JPG) ![C](same.png)", files);
    expect(found?.images.map(({ name }) => name)).toEqual([
      expect.stringMatching(/^[\da-f]{16}\.png$/),
      expect.stringMatching(/^[\da-f]{16}\.jpg$/),
    ]);
    const [image] = found?.images ?? [];
    expect(found?.html).toContain(`<img src="/sidor-ai-marketplace/readme-images/${image?.name}" alt="A" loading="lazy">`);
  });

  it("have no address of their own when they are SVG", () => {
    expect(readme("![C](c.svg)", files)).toEqual({
      html: `<p><img src="data:image/svg+xml;base64,${btoa("<svg/>")}" alt="C" loading="lazy"></p>`,
      images: [],
    });
  });

  it("keep their size, and without a description get the file name", () => {
    expect(html('<img src="b.JPG" width="40" style="width: 9999px">', files)).toMatch(/<img src="[^"]+" width="40" alt="b.JPG" loading="lazy">/);
  });

  it.each([
    ["https://img.shields.io/badge/a-b-green", 'image "https://img.shields.io/badge/a-b-green" is not a file of the plugin: put the image into plugins/demo/ and use a relative path'],
    ["//example.com/a.png", 'image "//example.com/a.png" is not a file of the plugin'],
    ["data:image/png;base64,AAAA", "is not a file of the plugin"],
    ["../../other.png", "is outside plugins/demo/"],
    ["../demo-2/a.png", "is outside plugins/demo/"],
    ["missing.png", "is not found: there is no file plugins/demo/missing.png"],
    ["d.html", "must be one of .png, .jpg, .jpeg, .gif, .webp, .avif, .svg"],
  ])("stop the build: %s", (src, message) => {
    expect(() => readme(`![](${src})`, files)).toThrow(`plugins/demo/README.md: image "`);
    expect(() => readme(`<img src="${src}">`, files)).toThrow(message);
  });

  it("do not follow symbolic links", () => {
    const root = makePlugin({}, { "README.md": "![](docs/a.png)" });
    mkdirSync(join(root, "plugins/demo/docs"));
    symlinkSync("/etc/hosts", join(root, "plugins/demo/docs/a.png"));
    expect(() => read(root)).toThrow("symbolic links are not allowed");
  });
});

describe("a hostile README", () => {
  const { html: hostile, images } = read(HOSTILE_FIXTURE).get("hostile-tools") ?? { html: "", images: [] };
  const tags = [...hostile.matchAll(/<([a-z]\w*)((?:\s+[\w-]+(?:="[^"]*")?)*)>/g)];

  it("keeps only allowed elements and attributes", () => {
    expect([...new Set(tags.map(([, tag]) => tag))].sort()).toEqual(["a", "code", "details", "h3", "img", "p", "summary"]);
    const names = tags.flatMap(([, , attributes]) => [...(attributes ?? "").matchAll(/([\w-]+)(?:="[^"]*")?/g)].map(([, name]) => name));
    expect([...new Set(names)].sort()).toEqual(["alt", "href", "id", "loading", "name", "open", "src", "title"]);
    // Outside of attribute values, nothing else looks like a tag.
    expect(tags).toHaveLength(hostile.replace(/="[^"]*"/g, "").match(/<[^/]/g)?.length ?? 0);
  });

  it("keeps its harmless text", () => {
    for (const text of ["must stay", "Text in details", "markdown link", "Styled text", "The last paragraph."]) {
      expect(hostile).toContain(text);
    }
  });

  it("does not copy the SVG with a script to the site", () => {
    expect(images.map(({ file }) => file.replace(/^.*\//, ""))).toEqual(["pixel.png", "broken.png"]);
  });
});
