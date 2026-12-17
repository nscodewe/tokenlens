import { findModel, fits, models, snapshot, type CatalogModel } from "../data/pricing";
import { assessments, qualifies, tierFor } from "../data/quality";
import {
  assumptionsSchema, workloadSchema, type Assumptions, type WorkloadLine,
} from "../schemas/workload";
import { savings, share, zero } from "./money";
import { baselineCost, quoteModel, type Quote } from "./tariffs";

function option(quote: Quote, line: WorkloadLine) {
  const id = quote.model.id;
  return {
    ...quote,
    tier: tierFor(id, line.task),
    ...assessments[id],
  };
}

// Stable sort preserves catalog order on ties. Keep the incumbent on equal cost.
function byCost(a: { cost: bigint }, b: { cost: bigint }) {
  return a.cost < b.cost ? -1 : a.cost > b.cost ? 1 : 0;
}

export function alternatives(line: WorkloadLine, policy: Assumptions) {
  return models
    .filter(model => model.id !== line.modelId
      && fits(model, line.avgInputTokens, line.avgOutputTokens)
      && qualifies(model.id, line.task, line.quality))
    .map(model => option(quoteModel(model, line, BigInt(line.monthlyRequests), policy), line))
    .sort(byCost);
}

// Routing is a partial migration. Both destinations must independently
// satisfy the requested quality floor, even for the assumed easy traffic.
export function route(
  line: WorkloadLine, current: CatalogModel, target: CatalogModel, policy: Assumptions,
) {
  const count = BigInt(line.monthlyRequests);
  const moved = share(count, policy.routePercent);
  if (moved === zero || moved === count || current.id === target.id
      || !qualifies(current.id, line.task, line.quality)
      || !qualifies(target.id, line.task, line.quality)
      || !fits(target, line.avgInputTokens, line.avgOutputTokens)) return null;
  const retained = quoteModel(current, line, count - moved, policy);
  const routed = quoteModel(target, line, moved, policy);
  const displaced = baselineCost(line, moved, retained.rates);
  if (routed.list >= displaced) return null;
  return {
    retained, routed: option(routed, line),
    cost: retained.cost + routed.cost,
    listSavings: displaced - routed.list,
  };
}

function optimizeLine(line: WorkloadLine, policy: Assumptions) {
  const model = findModel(line.provider, line.modelId);
  if (!model) throw new Error("Expected a validated workload line");
  const incumbent = option(quoteModel(model, line, BigInt(line.monthlyRequests), policy), line);
  const meetsFloor = qualifies(model.id, line.task, line.quality);
  const candidates = alternatives(line, policy);
  const bestRoute = candidates
    .map(candidate => route(line, model, candidate.model, policy))
    .filter(r => r !== null)
    .filter(r => r.cost < incumbent.list)
    .sort(byCost)[0] ?? null;

  // Compare complete plans. Do not attach current-model discounts to a switch.
  const replacement = candidates[0];
  const keepCost = meetsFloor ? incumbent.cost : incumbent.list;
  const switchModel = replacement && replacement.cost < keepCost;
  const singleCost = switchModel ? replacement.cost : keepCost;
  const useRoute = bestRoute && bestRoute.cost < singleCost;
  const selected = useRoute ? [bestRoute.retained, bestRoute.routed]
    : switchModel ? [replacement] : meetsFloor ? [incumbent] : [];
  const optimized = useRoute ? bestRoute.cost : singleCost;
  const contributions = {
    replacement: !useRoute && switchModel ? incumbent.list - replacement.list : zero,
    routing: useRoute ? bestRoute.listSavings : zero,
    batching: selected.reduce((sum, q) => sum + q.batchSavings, zero),
    caching: selected.reduce((sum, q) => sum + q.cacheSavings, zero),
  };
  const totals = savings(incumbent.list, optimized);
  const reason = !selected.length ? "No lower-cost option meets the requested quality and limits."
    : useRoute ? "Split eligible traffic while preserving the quality floor on both models."
    : switchModel ? "Switch to the lowest-cost qualifying model after eligible discounts."
    : totals.monthly > zero ? "Keep the model and apply only the discounts that reduce its bill."
    : "No independent savings found for this traffic and quality floor.";
  return {
    line, incumbent, currentMeetsQuality: meetsFloor, selected, reason, contributions,
    bestRoute,
    alternatives: candidates.slice(0, 3).map(candidate => ({
      ...candidate, cheaperThanBaseline: candidate.cost < incumbent.list,
    })),
    ...totals,
  };
}

export function optimizeWorkload(input: unknown, assumptions: unknown = {}) {
  const policy = assumptionsSchema.parse(assumptions);
  const workload = workloadSchema.parse(input);
  const lines = workload.lines.map(line => optimizeLine(line, policy));
  const baseline = lines.reduce((sum, line) => sum + line.baseline, zero);
  const optimized = lines.reduce((sum, line) => sum + line.optimized, zero);
  const totals = savings(baseline, optimized);
  const contributions = lines.reduce((sum, { contributions: c }) => ({
    replacement: sum.replacement + c.replacement,
    routing: sum.routing + c.routing,
    batching: sum.batching + c.batching,
    caching: sum.caching + c.caching,
  }), { replacement: zero, routing: zero, batching: zero, caching: zero });
  return {
    snapshot, policy, lines, contributions, ...totals,
    alreadyEfficient: totals.monthly === zero && lines.every(line => line.currentMeetsQuality),
    qualityUnresolved: lines.some(line => !line.selected.length),
  };
}
