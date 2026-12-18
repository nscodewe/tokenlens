import { expect, it } from "vitest";
import { formatUsd } from "../../engine/money";
import { optimizeWorkload } from "../../engine/optimizer";
import { newDraft, validateDraft } from "./draft";
import { analyze, decimal, dollars, nextStep, preview, reduction } from "./report";

it("preserves all significant digits in large and signed sub-cent values", () => {
  expect(dollars(decimal(BigInt("987654321012345678901234567890")))).toBe("$987,654,321,012,345,678.90123456789");
  expect(dollars(decimal(BigInt(-1)))).toBe("−$0.000000000001");
  expect(decimal(BigInt(0))).toBe("0.00");
});

it("serializes an extreme report without BigInt leaks or unsafe conversions", () => {
  const draft = newDraft(true);
  draft.lines[0].monthlyRequests = String(Number.MAX_SAFE_INTEGER);
  const { workload, policy } = validateDraft(draft).valid!;
  const original = optimizeWorkload(workload, policy);
  const report = analyze(draft)!;
  expect(JSON.parse(JSON.stringify(report))).toEqual(report);
  const [whole, fraction] = report.annual.split(".");
  expect(whole + "." + fraction.padEnd(12, "0")).toBe(formatUsd(original.annual, 12));
  expect(preview(workload.lines, policy).baseline).toBe(report.baseline);
  expect(report.contributions.every(c => Number.isFinite(c.width))).toBe(true);
});

it("handles zero spend and avoids implying a 100% reduction on tiny residuals", () => {
  const draft = newDraft(true);
  draft.lines[0].monthlyRequests = "0";
  const result = analyze(draft)!;
  expect(result.emptyCost).toBe(true);
  expect(result.reduction).toBe("—");
  expect(result.contributions.every(c => c.width === 0)).toBe(true);
  expect(reduction(BigInt(99999), BigInt(100000))).toBe(">99.9%");
  expect(reduction(BigInt(1), BigInt(100000))).toBe("<0.1%");
});

it("offers price watching for an efficient workload without counting commitment", () => {
  const draft = newDraft(true);
  Object.assign(draft.lines[0], { provider: "mistral", modelId: "ministral-3-3b-25-12",
    quality: "economy", batchEligiblePercent: "0" });
  const report = analyze(draft)!;
  expect(report.efficient).toBe(true);
  expect(report.action).toBe("alerts");
  expect(report.monthly).toBe("0.00");
  expect(report.commitment.monthly).not.toBe("0.00");
});

it("keeps the alternatives list empty when no other model fits", () => {
  const draft = newDraft(true);
  Object.assign(draft.lines[0], { provider: "google", modelId: "gemini-3.5-flash-lite",
    avgInputTokens: "1048576", avgOutputTokens: "65536", quality: "economy" });
  expect(analyze(draft)!.lines[0].alternatives).toHaveLength(0);
});

it.each([
  ["49999999999999", "alerts"], ["50000000000000", "standard"],
  ["1000000000000000", "standard"], ["1000000000000001", "consult"],
])("routes exact monthly amount %s to %s", (amount, action) => {
  expect(nextStep(BigInt(amount), false)).toBe(action);
});
