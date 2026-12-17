import { expect, it } from "vitest";
import { models, type ModelId } from "../data/pricing";
import { assumptionsSchema, type WorkloadLine } from "../schemas/workload";
import { formatUsd, price, zero } from "./money";
import { quoteModel } from "./tariffs";

function quote(id: ModelId, overrides: Partial<WorkloadLine> = {}, options = {}) {
  const model = models.find(m => m.id === id)!;
  const line: WorkloadLine = {
    provider: model.provider, modelId: id, monthlyRequests: 10,
    avgInputTokens: 2000, avgOutputTokens: 0, task: "chat", quality: "economy",
    repeatedPrefixPercent: 100, batchEligiblePercent: 0, ...overrides,
  };
  return quoteModel(model, line, BigInt(line.monthlyRequests), assumptionsSchema.parse(options));
}

it("uses both input and output at standard rates", () => {
  const q = quote("gpt-6.3-astra", { monthlyRequests: 1000, avgOutputTokens: 500 });
  expect(formatUsd(q.list)).toBe("36.00");
});

it("switches all OpenAI tokens including reads, writes and batch above 272k", () => {
  const short = quote("gpt-6.2-sol", { avgInputTokens: 272000 });
  const long = quote("gpt-6.2-sol", { avgInputTokens: 272001 });
  expect(short.rates.input).toBe("2");
  expect(long.rates).toMatchObject({ input: "4", output: "15", read: "0.2", write: "5",
    batch: { input: "2", output: "7.5", read: "0.1", write: "2.5" } });
});

it("uses total prompt length for the Haiku boundary even with a cached prefix", () => {
  expect(quote("claude-haiku-5-5", { avgInputTokens: 100000 }).rates.input).toBe("0.1");
  expect(quote("claude-haiku-5-5", { avgInputTokens: 100001 }).rates.write).toBe("0.625");
});

it("charges cold writes and hit reads only on the repeated prefix", () => {
  const q = quote("claude-sonnet-5-5", { repeatedPrefixPercent: 50 });
  // 10k ordinary tokens, 3k writes, 7k reads.
  expect(q.onlineCache).toMatchObject({ reads: BigInt(7), misses: BigInt(3) });
  expect(formatUsd(q.cost, 4)).toBe("0.0282");
});

it("skips tiny prefixes and loss-making writes", () => {
  expect(quote("gpt-6-luna", { avgInputTokens: 1023 }).cacheSavings).toBe(zero);
  expect(quote("gpt-6-luna", { avgInputTokens: 1024 }).cacheSavings).toBeGreaterThan(zero);
  expect(quote("claude-opus-5-5", {}, { cacheHitPercent: 0 }).cacheSavings).toBe(zero);
});

it("charges explicit storage once and rejects an uneconomic cache", () => {
  const line = { avgInputTokens: 10000 };
  const cheap = quote("gemini-3.5-flash-lite", line, { storageHours: 1 });
  expect(formatUsd(cheap.cost, 3)).toBe("0.013");
  expect(cheap.onlineCache.storage).toBe(BigInt(10_000_000_000));
  const costly = quote("gemini-3.5-flash-lite", line);
  expect(costly.cost).toBe(costly.list);
});

it("combines Gemini implicit hits with batch using the discounted read rate", () => {
  const q = quote("gemini-4-carbon", { avgInputTokens: 10000, batchEligiblePercent: 100 },
    { cacheHitPercent: 100 });
  // One miss at $2/M and nine reads at $0.10/M.
  expect(formatUsd(q.cost, 3)).toBe("0.029");
  expect(q.list - q.cost).toBe(q.cacheSavings + q.batchSavings);
});

it("only batches eligible whole requests and charges both token types", () => {
  const q = quote("claude-opus-5-5", { monthlyRequests: 11, avgOutputTokens: 100,
    repeatedPrefixPercent: 0, batchEligiblePercent: 25 });
  expect(q.batchRequests).toBe(BigInt(2));
  expect(formatUsd(q.cost, 3)).toBe("0.100");
});

it("keeps one cache when splitting into two cold pools costs more", () => {
  const q = quote("claude-sonnet-5-5", { batchEligiblePercent: 50 }, { cacheHitPercent: 100 });
  expect(formatUsd(q.cost, 5)).toBe("0.00680");
  expect(q.batchRequests).toBe(zero);
});

it("prices Anthropic batch writes separately from online cache writes", () => {
  const q = quote("claude-sonnet-5-5", { monthlyRequests: 110, batchEligiblePercent: 50 },
    { cacheHitPercent: 100 });
  // Each pool has 1 write + 54 reads. Batch halves that pool's cost.
  expect(formatUsd(q.cost, 5)).toBe("0.02370");
  expect(q.batchCache?.misses).toBe(BigInt(1));
});

it("rounds Mistral to 64-token blocks and never stacks unverified batch reads", () => {
  const q = quote("mistral-large-4-0", { avgInputTokens: 127, batchEligiblePercent: 50 });
  expect(q.onlineCache.prefix).toBe(BigInt(64));
  expect(q.batchCache?.available).toBe(false);
});

it("can prefer cache alone to batching the entire Mistral prefix", () => {
  const q = quote("mistral-large-4-0", { avgInputTokens: 128, batchEligiblePercent: 100 });
  expect(q.batchOnlySavings).toBeGreaterThan(zero);
  expect(q.batchRequests).toBe(zero);
});

it("requires two DeepSeek observations of a shared partial prefix and honors off-peak pricing", () => {
  const args = { repeatedPrefixPercent: 50 };
  const q = quote("deepseek-flash", args, { cacheHitPercent: 100, deepSeekPeriod: "offPeak" });
  expect(q.onlineCache.reads).toBe(BigInt(8));
  expect(formatUsd(q.cost, 6)).toBe("0.001824");
  expect(quote("deepseek-flash", args, { cacheHitPercent: 100 }).cost).toBe(q.cost * BigInt(2));
});

it("excludes unverified cache and batch discounts for hosted models", () => {
  const q = quote("zai-org/GLM-5.3", { batchEligiblePercent: 100 });
  expect(q.cost).toBe(q.list);
  expect(q.onlineCache.available).toBe(false);
  expect(q.batchSupported).toBe(false);
});

it("rounds half up only for display and rejects overprecise rates", () => {
  expect(formatUsd(price(BigInt(5000), "1"))).toBe("0.01");
  expect(() => price(BigInt(1), "0.000001")).toThrow();
});
