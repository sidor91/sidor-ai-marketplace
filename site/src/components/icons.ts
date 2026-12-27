import type { ArtifactType } from "../indexer/types.ts";

/** Line icons: the side of the square they are drawn in, the width of the line and its path. */
export const ICONS = {
  plugin: [18, 1.5, "M9 2 15.5 5.5v7L9 16 2.5 12.5v-7zM2.5 5.5 9 9l6.5-3.5M9 9v7"],
  skill: [18, 1.5, "M4 2h7l3.5 3.5V16H4zM11 2v3.5h3.5M6.5 9h5M6.5 12h5"],
  agent: [18, 1.5, "M9 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 16v-1.5A3.5 3.5 0 0 1 6.5 11h5a3.5 3.5 0 0 1 3.5 3.5V16"],
  command: [18, 1.5, "M2 3h14v12H2zM5 7l2.5 2L5 11M9.5 11.5H13"],
  hook: [18, 1.5, "M11 2v8.5a4 4 0 1 1-8 0V9M1 11l2-2.5L5.5 11M11 2a1.5 1.5 0 1 0 3 0"],
  mcp: [18, 1.5, "M2.5 3h13v5h-13zM2.5 10h13v5h-13zM5.5 5.5h.01M5.5 12.5h.01M8.5 5.5h4M8.5 12.5h4"],
  external: [18, 1.6, "M7 4H3.5v10.5H14V11M10 3h5v5M15 3 8.5 9.5"],
  close: [18, 1.8, "M4 4l10 10M14 4 4 14"],
  search: [24, 2, "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20.5 20.5"],
  filters: [16, 1.7, "M2 4h12M4.5 8h7M6.5 12h3"],
  info: [20, 1.7, "M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM10 9v5M10 6h.01"],
  expand: [16, 1.8, "m3.5 6 4.5 4.5L12.5 6"],
  copy: [16, 1.6, "M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3"],
  check: [16, 1.6, "m3 8.5 3.2 3.2L13 5"],
  remove: [12, 1.8, "M2 2l8 8M10 2 2 10"],
} as const satisfies Record<ArtifactType, IconShape> & Record<string, IconShape>;

type IconShape = readonly [box: number, line: number, path: string];
export type IconName = keyof typeof ICONS;
