import { gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { createSearch } from "../../src/search/engine.ts";
import { generateLarge } from "../fixtures/generate-large.ts";
import { goldenArtifacts } from "../fixtures/golden-catalog.ts";
import golden from "./golden.json" with { type: "json" };

const artifacts = goldenArtifacts();
const search = createSearch(artifacts);
const queries = [...golden.uk, ...golden.en] as [query: string, expected: string][];

function resultIds(query: string): string[] {
  const { hits, partial } = search(query);
  return [...hits, ...partial].map((hit) => hit.artifact.id);
}

describe("golden queries", () => {
  it("name artifacts that exist", () => {
    const ids = artifacts.map((artifact) => artifact.id);
    expect(ids).toEqual(expect.arrayContaining(queries.map(([, expected]) => expected)));
    expect([golden.uk.length, golden.en.length, golden.unrelated.length]).toEqual([10, 10, 5]);
  });

  it("have the expected artifact among the first three in at least 18 of 20", () => {
    const missed = queries
      .map(([query, expected]) => ({ query, expected, got: resultIds(query).slice(0, 3) }))
      .filter(({ expected, got }) => !got.includes(expected));
    expect(missed.length, JSON.stringify(missed, null, 2)).toBeLessThanOrEqual(2);
  });

  it.each(golden.unrelated)("finds nothing for: %s", (query) => {
    expect(resultIds(query)).toEqual([]);
  });
});

describe("500 artifacts", () => {
  const large = generateLarge(artifacts, 500);

  it("are a realistic load", () => {
    expect(new Set(large.map((artifact) => artifact.id)).size).toBe(500);
    // The limit for index.json is 1 MB; a much smaller catalog would prove nothing.
    expect(gzipSync(JSON.stringify(large)).length).toBeGreaterThan(500_000);
  });

  it("are searched within 100 ms, 95th percentile", () => {
    const searchLarge = createSearch(large);
    const typed = queries.flatMap(([query]) => [query, query.slice(0, Math.ceil(query.length / 2))]);
    const times = Array.from({ length: 5 }, () => typed)
      .flat()
      .map((query) => {
        const start = performance.now();
        searchLarge(query);
        return performance.now() - start;
      })
      .sort((a, b) => a - b);
    expect(times[Math.floor(times.length * 0.95)]).toBeLessThan(100);
  });
});
