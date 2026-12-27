import { describe, expect, it } from "vitest";
import { addCommand, installCommand } from "../../src/install.ts";

describe("installation commands", () => {
  it("are for a terminal and for a Claude Code session", () => {
    expect(addCommand("terminal", "owner/repo")).toBe("claude plugin marketplace add owner/repo");
    expect(installCommand("terminal", "demo", "market")).toBe("claude plugin install demo@market");
    expect(addCommand("session", "owner/repo")).toBe("/plugin marketplace add owner/repo");
    expect(installCommand("session", "demo", "market")).toBe("/plugin install demo@market");
  });
});
