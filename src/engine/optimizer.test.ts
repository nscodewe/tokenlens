import { expect, it } from "vitest";
import { models, fits } from "../data/pricing";
import { qualifies, tasks, tierFor } from "../data/quality";
import type { WorkloadLine } from "../schemas/workload";
import { formatUsd, zero } from "./money";
import { optimizeWorkload } from "./optimizer";

const line: WorkloadLine = {
  provider: "openai", modelId: "gpt-6.3-astra", task: "chat", quality: "economy",
  monthlyRequests: 1000, avgInputTokens: 2000, avgOutputTokens: 500,
  repeatedPrefixPercent: 0, batchEligiblePercent: 0,
};

it("finds the cheapest eligible replacement and separates the commitment", () => {
  const result = optimizeWorkload({ lines: [line] });
  expect(result.lines[0].selected[0].model.id).toBe("ministral-3-3b-25-12");
  expect(formatUsd(result.baseline)).toBe("36.00");
  expect(formatUsd(result.optimized)).toBe("0.25");
  expect(formatUsd(result.monthly)).toBe("35.75");
  expect(formatUsd(result.annual)).toBe("429.00");
  expect(formatUsd(result.meterline.additionalMonthly)).toBe("0.05");
  expect(formatUsd(result.meterline.committedMonthlyCost)).toBe("0.20");
});

it("ranks three distinct compatible alternatives with evidence for the requested task", () => {
  const [result] = optimizeWorkload({ lines: [{ ...line, task: "code", quality: "frontier" }] }).lines;
  expect(new Set(result.alternatives.map(q => q.model.id)).size).toBe(3);
  for (const [index, q] of result.alternatives.entries()) {
    expect(q.tier).toBe("frontier");
    expect(q.evidence).toMatch(/^https:/);
    if (index) expect(q.cost).toBeGreaterThanOrEqual(result.alternatives[index - 1].cost);
  }
  expect(tierFor("gpt-6.2-sol", "chat")).toBe("balanced");
});

it("routes a quarter of the requests and keeps the rest on the original model", () => {
  const [result] = optimizeWorkload({ lines: [line] }).lines;
  expect(result.bestRoute?.routed.requests).toBe(BigInt(250));
  expect(result.bestRoute?.retained.requests).toBe(BigInt(750));
  expect(formatUsd(result.bestRoute!.cost, 4)).toBe("27.0625");
  expect(result.contributions.routing).toBe(zero);
});

it("does not route frontier requests to an economical destination", () => {
  const [result] = optimizeWorkload({ lines: [{ ...line, quality: "frontier" }] }).lines;
  expect(result.bestRoute?.routed.tier).toBe("frontier");
});

it("excludes cheaper models that cannot fit the entire request", () => {
  const [result] = optimizeWorkload({ lines: [{ ...line, avgInputTokens: 400000 }] }).lines;
  expect(result.alternatives.some(q => q.model.id === "ministral-3-3b-25-12")).toBe(false);
  expect(result.selected[0].model.context).toBeGreaterThanOrEqual(400500);
});

it("uses the incumbent as a floor without claiming it meets a higher tier", () => {
  const result = optimizeWorkload({ lines: [{ ...line, provider: "mistral",
    modelId: "ministral-3-3b-25-12", quality: "frontier" }] });
  expect(result.qualityUnresolved).toBe(true);
  expect(result.alreadyEfficient).toBe(false);
  expect(result.lines[0].selected).toHaveLength(0);
  expect(result.monthly).toBe(zero);
});

it("does not force a switch or count Meterline as independent savings", () => {
  const result = optimizeWorkload({ lines: [{ ...line, provider: "mistral",
    modelId: "ministral-3-3b-25-12" }] });
  expect(result.alreadyEfficient).toBe(true);
  expect(result.annual).toBe(zero);
  expect(result.meterline.additionalMonthly).toBeGreaterThan(zero);
});

it("sums multiple lines before rounding", () => {
  const tiny = { ...line, monthlyRequests: 1, avgInputTokens: 1, avgOutputTokens: 0 };
  const result = optimizeWorkload({ lines: [line, tiny] });
  expect(formatUsd(result.baseline, 6)).toBe("36.000008");
  expect(formatUsd(result.optimized, 7)).toBe("0.2500001");
  expect(result.annual).toBe(result.lines[0].annual + result.lines[1].annual);
});

it("never counts displaced caching or both routing and replacement", () => {
  const [result] = optimizeWorkload({ lines: [{ ...line,
    repeatedPrefixPercent: 100, batchEligiblePercent: 50 }] }).lines;
  expect(result.incumbent.cacheSavings).toBeGreaterThan(zero);
  expect(result.contributions.replacement).toBeGreaterThan(zero);
  expect(result.contributions.routing).toBe(zero);
  expect(result.contributions.caching).toBe(result.selected[0].cacheSavings);
  expect(result.contributions.batching).toBe(result.selected[0].batchSavings);
  expect(Object.values(result.contributions).reduce((a,b) => a+b)).toBe(result.monthly);
});

it("handles zero requests with no savings or cash flow", () => {
  const result = optimizeWorkload({ lines: [{ ...line, monthlyRequests: 0 }] });
  expect(result.baseline).toBe(zero);
  expect(result.optimized).toBe(zero);
  expect(result.meterline.additionalMonthly).toBe(zero);
  expect(result.lines[0].bestRoute).toBeNull();
});

it("stays exact above Number precision and refuses unsafe request counts", () => {
  const extreme = { ...line, monthlyRequests: Number.MAX_SAFE_INTEGER };
  const result = optimizeWorkload({ lines: [extreme] });
  expect(result.baseline).toBe(BigInt(extreme.monthlyRequests) * BigInt(36_000_000_000));
  expect(() => optimizeWorkload({ lines: [{ ...extreme, monthlyRequests: 1e20 }] })).toThrow();
});

it("reconciles every selected pool across all providers and tasks", () => {
  expect(new Set(models.map(model => model.id)).size).toBe(models.length);
  for (const task of tasks) {
    const rows = models.map(model => ({
      ...line, provider: model.provider, modelId: model.id, task,
      avgInputTokens: 8192, repeatedPrefixPercent: 75, batchEligiblePercent: 33.33,
    }));
    const report = optimizeWorkload({ lines: rows });
    expect(Object.values(report.contributions).reduce((a, b) => a + b)).toBe(report.monthly);
    for (const row of report.lines) {
      expect(row.optimized).toBeLessThanOrEqual(row.baseline);
      expect(Object.values(row.contributions).reduce((a, b) => a + b)).toBe(row.monthly);
      expect(row.selected.reduce((sum, q) => sum + q.requests, zero)).toBe(BigInt(1000));
      for (const q of row.selected) {
        expect(qualifies(q.model.id, task, row.line.quality)).toBe(true);
        expect(fits(q.model, 8192, 500)).toBe(true);
        expect(q.list - q.batchSavings - q.cacheSavings).toBe(q.cost);
        expect(q.cost).toBeGreaterThanOrEqual(zero);
      }
    }
  }
});
