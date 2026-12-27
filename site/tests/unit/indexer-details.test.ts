import { describe, expect, it } from "vitest";
import { type PluginDetails, readDetails } from "../../src/indexer/details.ts";
import type { JsonObject } from "../../src/indexer/types.ts";
import { FULL_FIXTURE, makeMarket, makePlugin } from "../helpers/market.ts";

const details = (root: string, name = "demo"): PluginDetails | undefined => readDetails(root).get(name);
const external = (source: JsonObject, entry: JsonObject = {}): PluginDetails | undefined =>
  details(makeMarket([{ name: "demo", source, ...entry }]));

describe("readDetails", () => {
  it("reads every plugin of the marketplace", () => {
    expect(Object.fromEntries(readDetails(FULL_FIXTURE))).toEqual({
      "review-tools": {
        author: "Fixture Author",
        license: "MIT",
        examples: [{ uk: "Зроби рев'ю моїх змін", en: "Review my changes" }],
        changelog: "plugins/review-tools/CHANGELOG.md",
      },
      "test-tools": { author: "Fixture Author", license: "MIT", examples: [] },
      "remote-tools": {
        examples: [],
        source: { name: "example/remote-tools", url: "https://github.com/example/remote-tools" },
      },
    });
  });

  it("takes the author from the marketplace entry first, the license from plugin.json", () => {
    const manifest = { author: { name: "Own" }, license: "MIT" };
    const entry = { author: { name: "Entry", email: "a@example.com" }, license: "ISC" };
    expect(details(makePlugin(manifest, {}, entry))).toEqual({ author: "Entry", license: "MIT", examples: [] });
    expect(details(makePlugin({}, {}, { license: "ISC" }))?.license).toBe("ISC");
  });

  it("does not need any of the fields", () => {
    expect(details(makePlugin())).toEqual({ examples: [] });
  });

  it.each<[string, JsonObject, string, string | undefined]>([
    ["an npm package", { source: "npm", package: "@a/b" }, "@a/b", "https://www.npmjs.com/package/@a/b"],
    ["a private registry", { source: "npm", package: "b", registry: "https://npm.example.com" }, "b", undefined],
    ["a repository address", { source: "url", url: "https://gitlab.com/a/b.git" }, "gitlab.com/a/b", "https://gitlab.com/a/b"],
    ["an SSH address", { source: "url", url: "git@example.com:a/b.git" }, "git@example.com:a/b.git", undefined],
    ["an unsafe address", { source: "url", url: "javascript:alert(1)" }, "alert(1)", undefined],
    ["an unusual repository", { source: "github", repo: "a/b?x" }, "a/b?x", undefined],
    ["an unknown kind", { source: "other" }, "other", undefined],
  ])("links to the external source: %s", (_, source, name, url) => {
    expect(external(source)?.source).toEqual({ name, url });
  });

  it("does not show a token from the address of a source", () => {
    const found = external({ source: "url", url: "https://user:SECRET@example.com/a/b.git?key=SECRET" });
    expect(found?.source).toEqual({ name: "example.com/a/b", url: "https://example.com/a/b" });
  });

  it.each<[string, () => unknown, RegExp]>([
    ["a wrong author", () => details(makePlugin({ author: "Me" })), /^plugins\/demo\/\.claude-plugin\/plugin\.json: author must be an object/],
    ["a wrong entry", () => external({ source: "npm", package: "a" }, { license: 1 }), /^\.claude-plugin\/marketplace\.json: plugin "demo": license must be a string/],
    ["a source without its address", () => external({ source: "github" }), /plugin "demo": source\.repo is required/],
  ])("rejects %s", (_, read, message) => {
    expect(read).toThrow(message);
  });
});
