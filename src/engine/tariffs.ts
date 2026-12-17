import type { CatalogModel, Rates } from "../data/pricing";
import type { Assumptions, WorkloadLine } from "../schemas/workload";
import { price, share, zero } from "./money";

export function tariffFor(model: CatalogModel, input: number, policy: Assumptions) {
  if (model.long && input > model.long.above) return model.long.rates;
  if (model.offPeak && policy.deepSeekPeriod === "offPeak") return model.offPeak;
  return model.rates;
}

export function baselineCost(line: WorkloadLine, requests: bigint, rates: Rates) {
  return price(requests * BigInt(line.avgInputTokens), rates.input)
    + price(requests * BigInt(line.avgOutputTokens), rates.output);
}

// Each model and service class has an independent cold start. For stored
// contexts, a single pinned prefix is referenced by every request in the pool.
export function cacheQuote(
  model: CatalogModel, line: WorkloadLine, requests: bigint, rates: Rates, policy: Assumptions,
) {
  const cache = model.cache;
  const block = BigInt(cache.mode === "blocks" ? cache.minimum : 1);
  const prefix = share(BigInt(line.avgInputTokens), line.repeatedPrefixPercent) / block * block;
  if (requests === zero || line.repeatedPrefixPercent === 0 || !line.avgInputTokens) {
    return { available: false, reason: "no-reuse" } as const;
  }
  if (cache.mode === "unverified" || rates.read === null || rates.write === null) {
    return { available: false, reason: "unverified-rate-or-eligibility" } as const;
  }
  if (prefix < BigInt(cache.minimum ?? 1)) {
    return { available: false, reason: "prefix-too-short" } as const;
  }
  // A changed suffix requires common-prefix detection before DeepSeek can serve a hit.
  const warmup = cache.mode === "persisted" && prefix < BigInt(line.avgInputTokens) ? 2 : 1;
  const eligible = requests > BigInt(warmup) ? requests - BigInt(warmup) : zero;
  const reads = cache.mode === "storage" ? requests : share(eligible, policy.cacheHitPercent);
  const misses = requests - reads;
  const storage = cache.mode === "storage"
    ? price(prefix * BigInt(policy.storageHours), cache.storagePerHour)
    : zero;
  const regularCost = price(requests * prefix, rates.input);
  const readCost = price(reads * prefix, rates.read);
  const missCost = price(misses * prefix, rates.write);
  const delta = regularCost - readCost - missCost - storage;
  return {
    available: true, prefix, reads, misses, readCost, missCost, storage,
    savings: delta > zero ? delta : zero,
    applied: delta > zero,
  } as const;
}

export function quoteModel(
  model: CatalogModel, line: WorkloadLine, requests: bigint, policy: Assumptions,
) {
  const rates = tariffFor(model, line.avgInputTokens, policy);
  const list = baselineCost(line, requests, rates);
  const standardCache = cacheQuote(model, line, requests, rates, policy);
  const standardSaving = standardCache.available ? standardCache.savings : zero;
  const eligible = share(requests, line.batchEligiblePercent);
  const batch = rates.batch;
  const base = {
    model, requests, rates, list, standardCache,
    batchEligible: eligible, batchSupported: batch !== null,
  };
  const standard = {
    ...base, batchRequests: zero, batchSavings: zero, cacheSavings: standardSaving,
    onlineCache: standardCache, batchCache: null, cost: list - standardSaving,
  };
  if (!batch || eligible === zero) return { ...standard, batchOnlySavings: zero };

  const batchOnlySavings = baselineCost(line, eligible, rates) - baselineCost(line, eligible, batch);
  const onlineCache = cacheQuote(model, line, requests - eligible, rates, policy);
  const batchCache = cacheQuote(model, line, eligible, batch, policy);
  const cacheSavings = (onlineCache.available ? onlineCache.savings : zero)
    + (batchCache.available ? batchCache.savings : zero);
  const cost = list - batchOnlySavings - cacheSavings;
  if (cost >= standard.cost) return { ...standard, batchOnlySavings };
  return {
    ...base, batchOnlySavings, batchRequests: eligible, batchSavings: batchOnlySavings,
    onlineCache, batchCache, cacheSavings, cost,
  };
}

export type Quote = ReturnType<typeof quoteModel>;
