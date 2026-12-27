import { describe, expect, it } from "vitest";
import { langOfPath, preferredLang } from "../../src/i18n/languages.ts";

describe("the language of the browser", () => {
  it.each([
    [["uk-UA", "en"], "uk"],
    [["UK"], "uk"],
    [["de-DE", "en-GB", "uk"], "en"],
    [["pl", "uk"], "uk"],
    [["de"], "en"],
    [["constructor", ""], "en"],
    [[], "en"],
  ])("%j gives %s", (languages, lang) => {
    expect(preferredLang(languages)).toBe(lang);
  });
});

describe("the language of a path", () => {
  it.each([
    ["/base/uk/", "uk"],
    ["/base/en/plugins/gone/deep", "en"],
    ["/base/uk", "uk"],
    ["/base/ukr/", undefined],
    ["/base/toString/", undefined],
    ["/base/", undefined],
    ["/uk/", undefined],
  ])("%s gives %s", (path, lang) => {
    expect(langOfPath(path, "/base/")).toBe(lang);
  });
});
