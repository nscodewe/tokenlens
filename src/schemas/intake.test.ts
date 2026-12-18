import { describe, expect, it } from "vitest";
import { extraction } from "./intake";

const line = {
  name: "Support", provider: "openai", modelId: "gpt-6-luna", monthlyRequests: 40000,
  avgInputTokens: 1400, avgOutputTokens: 120, task: "chat", quality: "balanced",
  repeatedPrefixPercent: 50, batchEligiblePercent: 0, inferred: ["quality", "avgOutputTokens"],
};

describe("extraction", () => {
  it("preserves inference labels separately for each workload", () => {
    const lines = [line, { ...line, name: "Tagging", task: "classification", inferred: [] }];
    expect(extraction.parse({ lines })).toEqual({ lines });
  });

  it.each([
    { provider: "anthropic" }, { modelId: "GPT-4-class" }, { avgOutputTokens: 128001 },
    { monthlyRequests: "40k" }, { avgInputTokens: -1 }, { repeatedPrefixPercent: 2.001 },
    { batchEligiblePercent: 101 }, { quality: "cheap" }, { task: "advice" },
    { inferred: undefined }, { inferred: ["cost"] }, { inferred: ["name", "name"] },
    { monthlyCost: 1 }, { name: "x".repeat(81) },
  ])("rejects invalid fields in any line %#", patch => {
    expect(extraction.safeParse({ lines: [line, { ...line, ...patch }] }).success).toBe(false);
  });

  it("rejects abstention, excessive lines and unsolicited recommendations", () => {
    for (const raw of [{ lines: [] }, { lines: Array(7).fill(line) }, { lines: [line], advice: "buy" }]) {
      expect(extraction.safeParse(raw).success).toBe(false);
    }
  });
});
