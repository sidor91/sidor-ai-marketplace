import type { JsonObject } from "../../src/indexer/types.ts";
import { tokenize } from "../../src/search/normalize.ts";
import type { Files } from "../helpers/market.ts";
import { goldenArtifacts } from "./golden-catalog.ts";

/** The catalog is designed for this many artifacts. */
export const LARGE_COUNT = 500;
/** The plugin with the longest page: every fifth component is in it. lighthouserc.mjs opens it. */
const LARGEST_PLUGIN = "everything-kit";

/**
 * How many artifacts of each type there are and how long their texts are, in characters
 * without markup. The shares and lengths are those of the real plugins in December 2026.
 */
const PLUGINS = { count: 75, lengths: [1600, 2400, 2500, 3700] };
const SKILLS = { count: 270, lengths: [2300, 3200, 4000, 4400, 4600, 5200, 5500, 6500, 6900, 7000, 11900, 12500, 12500, 14600] };
const AGENTS = { count: 110, lengths: [3000, 3600, 4500, 5800, 6300, 6600] };
const HOOKS = 35;
const SERVERS = 10;

const CATEGORIES = ["data", "delivery", "design", "integrations", "quality", "security", "testing", "workflow"];
const RARE_WORDS = 3500;
const EVENTS = ["PreToolUse", "PostToolUse", "SessionStart", "Stop", "UserPromptSubmit"];

/** A marketplace with 500 artifacts that weigh as much as real ones. It is always the same. */
export function largeMarket(): Files {
  const random = mulberry32(1);
  const write = writer(random);
  const pick = <T>(list: readonly T[], i: number): T => list[i % list.length] as T;
  const names = [LARGEST_PLUGIN, ...Array.from({ length: PLUGINS.count - 1 }, (_, i) => `${write.name()}-${i}`)];
  const files: Files = {};
  const plugins = names.map((name, i) => {
    const components: Record<string, JsonObject> = {};
    const hooks: Record<string, JsonObject[]> = {};
    const servers: Record<string, JsonObject> = {};
    const manifest: JsonObject = {
      name,
      version: `1.${i}.0`,
      description: write.english(130),
      keywords: write.keywords(8),
      author: { name: "Fixture Author" },
      license: "MIT",
      hooks,
      mcpServers: servers,
      metadata: {
        catalog: {
          descriptionUk: write.ukrainian(130),
          keywordsUk: write.keywords(4, "uk"),
          examples: [1, 2, 3].map(() => ({ uk: write.ukrainian(60), en: write.english(60) })),
          components,
        },
      },
    };
    files[`plugins/${name}/.claude-plugin/plugin.json`] = manifest;
    files[`plugins/${name}/README.md`] = `# ${name}\n\n${write.markdown(pick(PLUGINS.lengths, i))}`;
    return { name, components, hooks, servers };
  });

  /** Every fifth component belongs to the largest plugin, the rest are spread evenly. */
  const ownerOf = (i: number): (typeof plugins)[number] => pick(plugins, i % 5 === 0 ? 0 : 1 + ((i * 7) % (plugins.length - 1)));
  const translate = (components: Record<string, JsonObject>, key: string): void => {
    components[key] = { descriptionUk: write.ukrainian(110), keywordsUk: write.keywords(7, "uk") };
  };
  for (const [group, { count, lengths }] of [["skills", SKILLS], ["agents", AGENTS]] as const) {
    for (let i = 0; i < count; i++) {
      const owner = ownerOf(i);
      const name = `${write.name()}-${i}`;
      const path = group === "skills" ? `skills/${name}/SKILL.md` : `agents/${name}.md`;
      files[`plugins/${owner.name}/${path}`] =
        `---\nname: ${name}\ndescription: ${write.english(300)}\n---\n\n${write.markdown(pick(lengths, i))}`;
      translate(owner.components, `${group}/${name}`);
    }
  }
  for (let i = 0; i < HOOKS; i++) {
    const { hooks } = ownerOf(i);
    const command = `\${CLAUDE_PLUGIN_ROOT}/hooks/${write.name()}.sh --mode ${write.name()}`;
    (hooks[pick(EVENTS, i)] ??= []).push({ matcher: `Tool${i}`, hooks: [{ type: "command", command }] });
  }
  for (let i = 0; i < SERVERS; i++) {
    ownerOf(i).servers[`${write.name()}-${i}`] = { type: "http", url: `https://${write.name()}.example.com/mcp` };
  }

  files[".claude-plugin/marketplace.json"] = {
    name: "large-market",
    owner: { name: "Fixture Author" },
    plugins: names.map((name, i) => ({
      name,
      source: `./plugins/${name}`,
      category: pick(CATEGORIES, i),
      tags: write.keywords(2),
    })),
  };
  return files;
}

/** Writes texts whose words follow Zipf's law, as in natural ones, so that they compress as real files do. */
function writer(random: () => number) {
  // The golden queries find these words, so a search in the large catalog has much to rank.
  const known = [...new Set(goldenArtifacts().flatMap(({ description, body }) => tokenize(`${description.en} ${body}`)))];
  const english = [...known, ...randomWords(random, "etaoinshrdlucmfwypvbgkjqxz")];
  const ukrainian = randomWords(random, "оаинтвеілрскдумпзябгчйхжшюєїщцф");
  const word = (words: string[]): string => words[Math.floor(words.length ** random()) - 1] as string;
  const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

  function text(words: string[], length: number): string {
    let result = "";
    while (result.length < length) {
      const sentence = Array.from({ length: 5 + Math.floor(random() * 14) }, () => word(words) + (random() < 0.08 ? "," : ""));
      result += `${result ? " " : ""}${capital(sentence.join(" ")).replace(/,$/, "")}.`;
    }
    return `${result.slice(0, length - 1).replace(/[ ,.]+$/, "")}.`;
  }
  const code = (): string =>
    Array.from({ length: 6 }, () => `const ${word(english)}${capital(word(english))} = ${word(english)}(${Math.floor(random() * 1000)});`).join("\n");

  return {
    name: (): string => `${word(english)}-${word(english)}`.toLowerCase().replace(/[^a-z0-9-]/g, "x"),
    english: (length: number): string => text(english, length),
    ukrainian: (length: number): string => text(ukrainian, length),
    keywords: (count: number, lang: "en" | "uk" = "en"): string[] =>
      Array.from({ length: count }, () => word(lang === "uk" ? ukrainian : english)),
    markdown(length: number): string {
      const blocks: string[] = [];
      for (let written = 0, i = 0; written < length; i++) {
        const block =
          i % 5 === 4 ? `\`\`\`ts\n${code()}\n\`\`\`` : i % 5 === 2 ? `- ${text(english, 120)}\n- ${text(english, 90)}` : text(english, 350);
        blocks.push(i % 3 === 0 ? `## ${capital(word(english))} ${word(english)}` : "", block);
        written += block.length;
      }
      return `${blocks.filter(Boolean).join("\n\n")}\n`;
    },
  };
}

function randomWords(random: () => number, letters: string): string[] {
  const letter = (): string => letters[Math.floor(letters.length ** random()) - 1] as string;
  return Array.from({ length: RARE_WORDS }, () => Array.from({ length: 3 + Math.floor(random() * 7) }, letter).join(""));
}

/** A small seeded generator: the test catalog must not change between runs. */
function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}
