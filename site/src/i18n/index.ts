import en from "./en.json" with { type: "json" };
import uk from "./uk.json" with { type: "json" };

export const LANGUAGES = { uk: "Українська", en: "English" } as const;

export type Lang = keyof typeof LANGUAGES;
export type Messages = typeof uk;

const MESSAGES: Record<Lang, Messages> = { uk, en };

export function messagesFor(lang: string): Messages {
  return MESSAGES[lang === "uk" ? "uk" : "en"];
}

/** Puts values into the `{name}` places of a message. */
export function fill(message: string, values: Record<string, string | number>): string {
  return message.replace(/\{(\w+)\}/g, (place, name: string) => String(values[name] ?? place));
}

/** A description in the language of the page, or in English if it is not translated. */
export function localize(description: { en: string; uk?: string }, lang: string): { text: string; lang: Lang } {
  return lang === "uk" && description.uk !== undefined
    ? { text: description.uk, lang: "uk" }
    : { text: description.en, lang: "en" };
}
