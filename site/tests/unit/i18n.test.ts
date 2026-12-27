import { describe, expect, it } from "vitest";
import en from "../../src/i18n/en.json" with { type: "json" };
import { fill } from "../../src/i18n/index.ts";
import uk from "../../src/i18n/uk.json" with { type: "json" };

/** Every message with the places for values that it has. */
function places(value: unknown, path = ""): string[] {
  if (typeof value === "string") return [`${path} ${(value.match(/\{\w+\}/g) ?? []).sort().join()}`];
  return Object.entries(value as object).flatMap(([key, item]) => places(item, `${path}.${key}`));
}

describe("messages", () => {
  it("are the same set in both languages, with the same places for values", () => {
    expect(places(en)).toEqual(places(uk));
  });

  it("do not judge plugins", () => {
    expect(JSON.stringify([uk, en])).not.toMatch(/безпечн|небезпек|перевірен|\bsafe|secure|verified|trusted/i);
  });

  it("take values as they are", () => {
    expect(fill("{a}: {b} {c}", { a: "$&{b}", b: 0 })).toBe("$&{b}: 0 {c}");
  });
});
