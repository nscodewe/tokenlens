import { expect, it } from "vitest";
import { assumptionsSchema, workloadSchema } from "./workload";

const valid = {
  provider: "openai", modelId: "gpt-6-luna", monthlyRequests: 100,
  avgInputTokens: 500, avgOutputTokens: 100, task: "chat", quality: "balanced",
  repeatedPrefixPercent: 10.25, batchEligiblePercent: 0,
};

it.each([
  { provider: "google" }, { provider: "unknown" }, { modelId: "unknown" },
  { monthlyRequests: -1 }, { monthlyRequests: "12" }, { monthlyRequests: NaN },
  { monthlyRequests: Number.MAX_SAFE_INTEGER + 1 }, { avgInputTokens: Infinity },
  { avgInputTokens: 0.1 }, { avgOutputTokens: -2 }, { avgOutputTokens: 128001 },
  { avgInputTokens: 1050000 }, { modelId: "gpt-6.2-sol", avgInputTokens: 922001 },
  { quality: "auto" }, { task: "other" },
  { repeatedPrefixPercent: 101 }, { batchEligiblePercent: -0.01 },
  { repeatedPrefixPercent: 0.001 }, { batchEligiblePercent: 1e-20 }, { cost: 1 },
])("rejects an invalid line even among valid lines %j", invalid => {
  expect(workloadSchema.safeParse({ lines: [valid, { ...valid, ...invalid }] }).success).toBe(false);
});

it("requires one to 100 lines", () => {
  for (const lines of [[], Array(101).fill(valid)]) {
    expect(workloadSchema.safeParse({ lines }).success).toBe(false);
  }
});

it("accepts the exact combined limit and separate Flash-Lite limits", () => {
  const lines = [
    { ...valid, avgInputTokens: 922000, avgOutputTokens: 128000 },
    { ...valid, provider: "google", modelId: "gemini-3.5-flash-lite",
      avgInputTokens: 1048576, avgOutputTokens: 65536 },
  ];
  expect(workloadSchema.parse({ lines }).lines).toEqual(lines);
});

it("rejects invalid scenario assumptions", () => {
  for (const policy of [
    { storageHours: 0 }, { routePercent: Infinity }, { cacheHitPercent: 110 },
    { deepSeekPeriod: "average" }, { meterlinePercent: 100 },
  ]) expect(assumptionsSchema.safeParse(policy).success).toBe(false);
});
