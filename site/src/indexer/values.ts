import { IndexError, type JsonObject } from "./types.ts";

export function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function expectObject(value: unknown, path: string, field: string): JsonObject {
  if (!isObject(value)) throw new IndexError(path, `${field} must be an object`);
  return value;
}

export function expectText(value: unknown, path: string, field: string): string {
  if (value === undefined || value === null) throw new IndexError(path, `${field} is required`);
  if (typeof value !== "string") throw new IndexError(path, `${field} must be a string`);
  const text = value.replace(/\s+/g, " ").trim();
  if (text === "") throw new IndexError(path, `${field} is required`);
  return text;
}

export function optionalText(value: unknown, path: string, field: string): string | undefined {
  return value === undefined ? undefined : expectText(value, path, field);
}

export function textList(value: unknown, path: string, field: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new IndexError(path, `${field} must be a list of strings`);
  return value.map((item, i) => expectText(item, path, `${field}[${i}]`));
}

export function unique(values: string[]): string[] {
  return [...new Set(values)];
}

/** Manifest fields that take one value or a list of them. */
export function asList(value: unknown): unknown[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? value : [value];
}

export function parseJson(text: string, path: string): JsonObject {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new IndexError(path, `invalid JSON: ${(error as Error).message}`);
  }
  return expectObject(value, path, "the file content");
}
