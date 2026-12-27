import { describe, expect, it } from "vitest";
import { isSameBundle } from "../../src/bundle/names.ts";
import { settingsFragment, teamCommands } from "../../src/bundle/output.ts";
import { formatShared, parseShared } from "../../src/bundle/share.ts";
import { createStore, type KeyValueStorage, STORAGE_KEY } from "../../src/bundle/store.ts";

const KNOWN = ["remote-tools", "review-tools", "test-tools"];
const MARKETPLACE = { name: "sidor-ai", repo: "sidor91/sidor-ai-marketplace" };
const none = { plugins: [], unknown: [], others: 0 };

function fakeStorage(text?: string): KeyValueStorage & { text: string | undefined } {
  return {
    text,
    getItem(key) {
      return key === STORAGE_KEY ? (this.text ?? null) : null;
    },
    setItem(key, value) {
      if (key === STORAGE_KEY) this.text = value;
    },
  };
}
const refuse = (): never => {
  throw new Error("SecurityError");
};

describe("the user's own bundle", () => {
  it("is saved in the storage, in the order of adding", () => {
    const storage = fakeStorage();
    const store = createStore(KNOWN, () => storage);
    expect(store.read()).toEqual(none);
    expect(store.toggle("test-tools")).toBe(true);
    expect(store.toggle("review-tools")).toBe(true);
    expect(createStore(KNOWN, () => storage).read().plugins).toEqual(["test-tools", "review-tools"]);
    store.toggle("test-tools");
    expect(store.read().plugins).toEqual(["review-tools"]);
    expect(storage.text).toBe('["review-tools"]');
  });

  it.each(["", "{", "null", "42", '"review-tools"', '{"0":"review-tools","length":1}', "[[]", "\u0000"])(
    "is empty if the stored data is broken: %j",
    (text) => {
      const storage = fakeStorage(text);
      const store = createStore(KNOWN, () => storage);
      expect(store.read()).toEqual(none);
      store.toggle("review-tools");
      expect(store.read().plugins).toEqual(["review-tools"]);
    },
  );

  it("takes only plugins of the catalog, each once", () => {
    const stored = ["review-tools", null, 7, {}, ["test-tools"], "gone-tools", "__proto__", "<b>", "review-tools", "test-tools"];
    const store = createStore(KNOWN, () => fakeStorage(JSON.stringify(stored)));
    expect(store.read()).toEqual({ plugins: ["review-tools", "test-tools"], unknown: ["gone-tools"], others: 6 });
  });

  it("sees what another tab has changed", () => {
    const storage = fakeStorage();
    const [first, second] = [createStore(KNOWN, () => storage), createStore(KNOWN, () => storage)];
    first.toggle("review-tools");
    second.toggle("test-tools");
    expect(first.read().plugins).toEqual(["review-tools", "test-tools"]);
  });

  it("lives as long as the page if the storage is not available", () => {
    const store = createStore(KNOWN, refuse);
    expect(store.read()).toEqual(none);
    expect(store.toggle("review-tools")).toBe(false);
    expect(store.toggle("test-tools")).toBe(false);
    expect(store.read().plugins).toEqual(["review-tools", "test-tools"]);
  });

  it("is kept if the storage is full, and saved when there is room again", () => {
    const storage = fakeStorage('["review-tools"]');
    const { setItem } = storage;
    const store = createStore(KNOWN, () => storage);
    storage.setItem = refuse;
    expect(store.toggle("test-tools")).toBe(false);
    expect(store.read().plugins).toEqual(["review-tools", "test-tools"]);
    storage.setItem = setItem;
    expect(store.toggle("remote-tools")).toBe(true);
    expect(storage.text).toBe('["review-tools","test-tools","remote-tools"]');
  });
});

describe("a bundle in a link", () => {
  it("is written as in the specification and read back", () => {
    expect(formatShared(["review-tools", "test-tools"])).toBe("?p=review-tools,test-tools");
    expect(parseShared("?p=review-tools,test-tools", KNOWN)).toEqual({ ...none, plugins: ["review-tools", "test-tools"] });
    expect(parseShared("?p=review-tools%2Ctest-tools", KNOWN)?.plugins).toEqual(["review-tools", "test-tools"]);
  });

  it("does not change the user's own bundle", () => {
    const storage = fakeStorage('["test-tools"]');
    const store = createStore(KNOWN, () => storage);
    const shared = parseShared("?p=review-tools", KNOWN);
    expect(storage.text).toBe('["test-tools"]');
    expect(store.write(shared?.plugins ?? [])).toBe(true);
    expect(store.read().plugins).toEqual(["review-tools"]);
  });

  it.each(["", "?", "?p=", "?p=,%20,", "?q=review-tools"])("is absent in %j", (search) => {
    expect(parseShared(search, KNOWN)).toBeUndefined();
  });

  it("skips repeated and unknown names", () => {
    expect(parseShared("?p=test-tools,gone, test-tools ,Review-Tools,<img src=x>,&p=review-tools", KNOWN)).toEqual({
      plugins: ["test-tools", "review-tools"],
      unknown: ["gone", "Review-Tools"],
      others: 1,
    });
    expect(parseShared("?p=constructor", KNOWN)).toEqual({ ...none, unknown: ["constructor"] });
  });

  it("may be very long", () => {
    const names = Array.from({ length: 50_000 }, (_, i) => `tools-${i}`);
    const shared = parseShared(`?p=${names.join(",")},review-tools,${"a".repeat(100_000)}`, KNOWN);
    expect(shared?.plugins).toEqual(["review-tools"]);
    expect(shared?.unknown).toHaveLength(10);
    expect(shared?.others).toBe(49_991);
  });

  it("is compared without the order", () => {
    expect(isSameBundle(["a", "b"], ["b", "a"])).toBe(true);
    expect(isSameBundle(["a"], ["a", "b"])).toBe(false);
    expect(isSameBundle(["a", "c"], ["a", "b"])).toBe(false);
  });
});

describe("what the team gets", () => {
  it("is a fragment of .claude/settings.json", () => {
    const text = settingsFragment(["review-tools", "test-tools"], MARKETPLACE);
    expect(JSON.parse(text)).toEqual({
      extraKnownMarketplaces: {
        "sidor-ai": { source: { source: "github", repo: "sidor91/sidor-ai-marketplace" } },
      },
      enabledPlugins: { "review-tools@sidor-ai": true, "test-tools@sidor-ai": true },
    });
    expect(text).toContain('\n  "enabledPlugins": {\n    "review-tools@sidor-ai": true,\n');
  });

  it("is a list of commands for a terminal", () => {
    expect(teamCommands(["review-tools", "test-tools"], MARKETPLACE).split("\n")).toEqual([
      "claude plugin marketplace add sidor91/sidor-ai-marketplace",
      "claude plugin install review-tools@sidor-ai --scope project",
      "claude plugin install test-tools@sidor-ai --scope project",
    ]);
  });
});
