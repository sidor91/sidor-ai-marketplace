export const LANGUAGES = { uk: "Українська", en: "English" } as const;

export type Lang = keyof typeof LANGUAGES;

const isLang = (code: string): code is Lang => Object.hasOwn(LANGUAGES, code);

/** The first of the user's languages that the site has. `languages` are as in `navigator.languages`. */
export function preferredLang(languages: readonly string[]): Lang {
  return languages.map((tag) => tag.toLowerCase().split("-")[0] as string).find(isLang) ?? "en";
}

/** The language of a page by its path; undefined outside the pages of a language. */
export function langOfPath(path: string, base: string): Lang | undefined {
  const [code = ""] = path.startsWith(base) ? path.slice(base.length).split("/") : [];
  return isLang(code) ? code : undefined;
}
