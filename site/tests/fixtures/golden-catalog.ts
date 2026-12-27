import type { Artifact, JsonObject } from "../../src/indexer/types.ts";
import { FULL_FIXTURE, index, makeMarket, markdown, type Files } from "../helpers/market.ts";

interface PluginSpec {
  description: string;
  category: string;
  tags?: string[];
  manifest?: JsonObject;
  /** File path to its frontmatter description and body. */
  files?: Record<string, [description: string, body: string]>;
}

/**
 * A catalog of realistic size for the golden queries. Most artifacts have only
 * English texts, as authors add the Ukrainian ones voluntarily.
 */
const PLUGINS: Record<string, PluginSpec> = {
  "git-flow": {
    description: "Everyday git helpers: commits, branches and pull requests",
    category: "workflow",
    tags: ["git"],
    manifest: { keywords: ["git", "commit", "branch"] },
    files: {
      "skills/commit-message/SKILL.md": ["Writes a clear commit message for staged changes", "Read `git diff --staged`. Follow Conventional Commits. Keep the subject under 50 characters."],
      "skills/resolve-conflicts/SKILL.md": ["Resolves merge conflicts and explains every choice", "List conflicted files, read both sides, keep the intent of each branch, then run the tests."],
      "commands/open-pr.md": ["Opens a pull request with a filled description", "Push the branch and call `gh pr create`. Summarise the changes and link the issue."],
    },
  },
  "db-tools": {
    description: "Schema design, migrations and query tuning for SQL databases",
    category: "backend",
    tags: ["database", "sql"],
    manifest: {
      keywords: ["postgres", "mysql"],
      mcpServers: { postgres: { command: "npx", args: ["-y", "@example/postgres-mcp"] } },
      metadata: {
        catalog: {
          descriptionUk: "Проєктування схеми, міграції та оптимізація SQL-запитів",
          components: { "mcp/postgres": { descriptionUk: "Доступ до бази даних PostgreSQL лише для читання" } },
        },
      },
    },
    files: {
      "skills/db-migration/SKILL.md": ["Creates reversible database migrations without downtime", "Expand, backfill, then contract. Never drop a column in the same release that stops using it."],
      "skills/query-tuning/SKILL.md": ["Finds slow SQL queries and suggests indexes", "Run EXPLAIN ANALYZE. Look for sequential scans and wrong row estimates."],
    },
  },
  "frontend-kit": {
    description: "Building accessible user interfaces with React",
    category: "frontend",
    tags: ["ui", "react"],
    files: {
      "skills/react-component/SKILL.md": ["Builds React components with typed props and stories", "Start from the design. Prefer composition. Add a story for each state."],
      "skills/a11y-audit/SKILL.md": ["Audits a page for accessibility problems against WCAG 2.2", "Run axe, then check keyboard order, focus and contrast by hand."],
      "agents/design-critic.md": ["Compares a page with its design mockup and lists differences", "Look at spacing, typography and colors. Take screenshots at three widths."],
    },
  },
  "security-kit": {
    description: "Finds vulnerabilities and leaked secrets",
    category: "quality",
    tags: ["security"],
    manifest: {
      hooks: { PreToolUse: [{ matcher: "Write|Edit", hooks: [{ type: "command", command: "scan-secrets.sh" }] }] },
    },
    files: {
      "skills/dependency-audit/SKILL.md": ["Checks dependencies for known vulnerabilities and suggests updates", "Run the package manager audit. Separate runtime packages from build tools."],
      "agents/threat-modeler.md": ["Builds a threat model for a feature", "Draw trust boundaries, walk through STRIDE and rank the risks."],
    },
  },
  "docs-writer": {
    description: "Keeps project documentation useful and up to date",
    category: "docs",
    tags: ["docs"],
    files: {
      "skills/readme/SKILL.md": ["Writes or updates a README from the code", "Explain what the project does, how to install it and how to run it."],
      "skills/api-docs/SKILL.md": ["Generates API reference documentation from OpenAPI or source code", "Describe every endpoint, its parameters, errors and an example."],
      "skills/adr/SKILL.md": ["Records an architecture decision with its context and consequences", "Use one file per decision. State the alternatives and why they were rejected."],
      "agents/translator.md": ["Translates documentation between English and Ukrainian", "Keep code, links and product names unchanged."],
    },
  },
  "testing-kit": {
    description: "Unit and end-to-end tests",
    category: "quality",
    tags: ["testing"],
    files: {
      "skills/unit-tests/SKILL.md": ["Writes unit tests for existing code", "Cover the edge cases first. One behaviour per test. Avoid mocks of your own code."],
      "skills/playwright-e2e/SKILL.md": ["Creates end-to-end browser tests with Playwright", "Use role locators. Do not sleep, wait for a state."],
      "agents/flaky-hunter.md": ["Finds the cause of flaky tests", "Repeat the test, compare the runs, look for time, order and network."],
    },
  },
  "ops-kit": {
    description: "Containers, pipelines and monitoring",
    category: "deploy",
    tags: ["devops"],
    files: {
      "skills/dockerfile/SKILL.md": ["Writes small and safe Docker images", "Use multi-stage builds, pin the base image, run as a normal user."],
      "skills/github-actions/SKILL.md": ["Sets up CI pipelines with GitHub Actions", "Cache dependencies, pin actions by SHA, give the token the least permissions."],
      "skills/kubernetes-deploy/SKILL.md": ["Deploys a service to Kubernetes with safe rollouts", "Set probes, limits and a rollback plan."],
      "agents/incident-helper.md": ["Investigates a production incident from logs and metrics", "Build a timeline, find the first error, propose a mitigation."],
    },
  },
  "perf-kit": {
    description: "Measures and improves application speed",
    category: "quality",
    tags: ["performance"],
    files: {
      "skills/profiling/SKILL.md": ["Profiles an application and removes bottlenecks", "Measure first. Change one thing. Measure again."],
      "skills/bundle-size/SKILL.md": ["Reduces the size of a JavaScript bundle", "Find heavy modules, split routes and drop duplicates."],
    },
  },
  "bug-hunter": {
    description: "Debugging from a stack trace to a fix",
    category: "quality",
    files: {
      "skills/debugging/SKILL.md": ["Finds the root cause of an error step by step", "Reproduce, narrow down, form a hypothesis, prove it, then fix."],
      "commands/explain-error.md": ["Explains an error message in plain words", "Say what failed, why, and what to check first."],
    },
  },
  "refactor-kit": {
    description: "Simplifies code without changing its behaviour",
    category: "quality",
    files: {
      "skills/refactoring/SKILL.md": ["Restructures messy code in small safe steps", "Keep the tests green after every step."],
      "skills/dead-code/SKILL.md": ["Removes unused code, files and exports", "Check dynamic imports and public API before deleting."],
    },
  },
  "planning-kit": {
    description: "From an idea to a plan with tasks",
    category: "workflow",
    tags: ["planning"],
    files: {
      "skills/write-spec/SKILL.md": ["Turns an idea into a specification with acceptance criteria", "Ask about users, limits and what is out of scope."],
      "skills/task-breakdown/SKILL.md": ["Splits a specification into small ordered tasks", "Each task has criteria, a check and dependencies."],
    },
  },
  "chat-bridge": {
    description: "Connects Claude to team chats",
    category: "integrations",
    manifest: {
      mcpServers: { slack: { type: "http", url: "https://slack.example.com/mcp" } },
      hooks: { Stop: [{ hooks: [{ type: "command", command: "notify-desktop.sh" }] }] },
      metadata: {
        catalog: {
          components: {
            "hooks/Stop": { descriptionUk: "Надсилає сповіщення, коли Claude завершив роботу" },
            "mcp/slack": { descriptionUk: "Читання й надсилання повідомлень у Slack" },
          },
        },
      },
    },
    files: {
      "skills/standup-report/SKILL.md": ["Prepares a daily standup report from commits and issues", "Group by project. Mention blockers."],
    },
  },
};

/** The golden catalog together with the full fixture. */
export function goldenArtifacts(): Artifact[] {
  const files: Files = {};
  const entries = Object.entries(PLUGINS).map(([name, spec]) => {
    files[`plugins/${name}/.claude-plugin/plugin.json`] = { name, ...spec.manifest };
    for (const [path, [description, body]] of Object.entries(spec.files ?? {})) {
      files[`plugins/${name}/${path}`] = markdown(`description: ${description}`, body);
    }
    const { description, category, tags = [] } = spec;
    return { name, source: `./plugins/${name}`, description, category, tags };
  });
  return [...index(makeMarket(entries, files)).artifacts, ...index(FULL_FIXTURE).artifacts];
}
