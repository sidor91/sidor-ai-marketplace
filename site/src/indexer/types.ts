export type ArtifactType = "plugin" | "skill" | "agent" | "command" | "hook" | "mcp";

export interface Revision {
  sha: string;
  date: string;
}

export interface Artifact {
  /** `review-tools` or `review-tools/skill/code-review` */
  id: string;
  type: ArtifactType;
  name: string;
  /** Name of the parent plugin; a plugin names itself. */
  plugin: string;
  description: { en: string; uk?: string };
  keywords: string[];
  /** Tags of the marketplace entry; components inherit them from their plugin. */
  tags: string[];
  category?: string;
  /** Set only for plugins stored in this repository, if plugin.json has it. */
  version?: string;
  /** Set only for plugins stored in this repository. */
  revision?: Revision;
  /** Plain text, at most MAX_BODY_LENGTH characters. */
  body: string;
  /** Path in the repository. */
  path: string;
}

export interface CatalogIndex {
  schemaVersion: 1;
  commit: string;
  marketplace: { name: string; repo: string };
  artifacts: Artifact[];
}

export type JsonObject = Record<string, unknown>;

/** Keeps index.json of 500 artifacts under 1 MB after gzip, see scripts/check-size.ts. */
export const MAX_BODY_LENGTH = 6000;

/** A problem in the marketplace content. Always names the file to fix. */
export class IndexError extends Error {
  readonly path: string;

  constructor(path: string, message: string) {
    super(`${path}: ${message}`);
    this.name = "IndexError";
    this.path = path;
  }
}
