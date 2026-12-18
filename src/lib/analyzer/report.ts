import { findModel, type Provider } from "../../data/pricing";
import { assessments, tierFor, type Task } from "../../data/quality";
import { formatUsd, zero } from "../../engine/money";
import { optimizeWorkload } from "../../engine/optimizer";
import { baselineCost, tariffFor, type Quote } from "../../engine/tariffs";
import type { Assumptions, WorkloadLine } from "../../schemas/workload";
import { validateDraft, type Draft } from "./draft";

export const providerNames: Record<Provider, string> = {
  openai: "OpenAI", anthropic: "Anthropic", google: "Google Gemini",
  mistral: "Mistral", deepseek: "DeepSeek", together: "Together AI",
};
export const taskNames: Record<Task, string> = {
  chat: "Chat", classification: "Classification / extraction", summarization: "Summarization",
  code: "Code generation", rag: "RAG / Q&A", agentic: "Agentic / multi-step",
};

export function decimal(amount: bigint) {
  return formatUsd(amount, 12).replace(/(\.\d{2}\d*?)0+$/, "$1");
}

export function groupDigits(value: string) {
  const [integer, fraction] = value.split(".");
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (fraction === undefined ? "" : "." + fraction);
}

export function dollars(amount: string) {
  return (amount.startsWith("-") ? "−$" : "$") + groupDigits(amount.replace(/^-/, ""));
}

export function reduction(saved: bigint, baseline: bigint) {
  if (baseline === zero) return "—";
  const tenths = (saved * BigInt(1000) + baseline / BigInt(2)) / baseline;
  if (tenths === zero && saved > zero) return "<0.1%";
  if (tenths === BigInt(1000) && saved < baseline) return ">99.9%";
  return `${tenths / BigInt(10)}.${tenths % BigInt(10)}%`;
}

export function nextStep(monthly: bigint, efficient: boolean) {
  const usd = BigInt("1000000000000");
  if (efficient || monthly < BigInt(50) * usd) return "alerts";
  return monthly > BigInt(1000) * usd ? "consult" : "standard";
}

// Only bounded visual ratios become floating-point chart coordinates.
function coordinate(value: bigint, scale: bigint) {
  return scale === zero ? 0 : Number(value * BigInt(100000) / scale) / 1000;
}

export function preview(lines: WorkloadLine[], policy: Assumptions) {
  let input = zero, output = zero, cost = zero, requests = zero;
  for (const row of lines) {
    const count = BigInt(row.monthlyRequests);
    requests += count;
    input += count * BigInt(row.avgInputTokens);
    output += count * BigInt(row.avgOutputTokens);
    const model = findModel(row.provider, row.modelId)!;
    cost += baselineCost(row, count, tariffFor(model, row.avgInputTokens, policy));
  }
  return {
    baseline: decimal(cost), requests: requests.toString(), input: input.toString(),
    output: output.toString(), inputShare: coordinate(input, input + output),
  };
}

const levers = {
  replacement: "Model replacement", batching: "Batch pricing",
  caching: "Prompt caching", routing: "Routing",
};

function contributions(values: Record<keyof typeof levers, bigint>) {
  const scale = Object.values(values).reduce((max, v) => {
    const abs = v < zero ? -v : v;
    return abs > max ? abs : max;
  }, zero);
  return (Object.keys(levers) as (keyof typeof levers)[]).map(key => ({
    name: levers[key], amount: decimal(values[key]), width: coordinate(values[key], scale),
  }));
}

function describeCache(pool: Quote["onlineCache"]) {
  if (!pool.available) {
    return {
      "no-reuse": "No repeated input in this pool.",
      "unverified-rate-or-eligibility": "Cache pricing or eligibility is unverified for this service.",
      "prefix-too-short": "The shared prefix is below the eligible minimum.",
    }[pool.reason];
  }
  if (!pool.applied) return "Expected reads do not offset cache costs.";
  const storage = pool.storage > zero ? ` including ${dollars(decimal(pool.storage))} storage` : "";
  return `${groupDigits(String(pool.reads))} estimated reads of ${groupDigits(String(pool.prefix))} tokens save ${dollars(decimal(pool.savings))}${storage}.`;
}

function describePlan(q: Quote) {
  const batch = !q.batchEligible ? "No whole requests qualify for batching."
    : !q.batchSupported ? "No verified batch discount."
    : q.batchRequests > zero ? `Batch ${groupDigits(String(q.batchRequests))} requests that can wait up to 24 hours.`
    : "Batching did not beat the online estimate after cache costs.";
  const online = q.requests > q.batchRequests ? `Online cache: ${describeCache(q.onlineCache)}` : "";
  const batched = q.batchCache ? `Batch cache: ${describeCache(q.batchCache)}` : "";
  return [batch, online, batched].filter(Boolean).join(" ");
}

function modelView(q: Quote, task: Task) {
  const { model, rates } = q;
  const { tradeoff, evidence } = assessments[model.id];
  return {
    id: model.id, name: model.name, provider: providerNames[model.provider],
    tier: tierFor(model.id, task), tradeoff, evidence, priceSource: model.source,
    rates, batchSource: model.batchSource, cacheSource: model.cacheSource,
    cost: decimal(q.cost), requests: q.requests.toString(), strategy: describePlan(q),
  };
}

type EngineReport = ReturnType<typeof optimizeWorkload>;
type EngineLine = EngineReport["lines"][number];

function explain(row: EngineLine, policy: Assumptions) {
  if (!row.selected.length) return "The current cost is carried forward. Review the quality requirement or consider a higher budget.";
  const switched = row.selected[0].model.id !== row.line.modelId;
  const alternative = row.alternatives[0];
  const change = !row.currentMeetsQuality ? "The current model falls below your estimated quality floor."
    : switched ? `Keeping the current model with eligible discounts would cost ${dollars(decimal(row.incumbent.cost))}/mo.`
    : !alternative ? "No other model passes the quality and token limits."
    : "A full switch would not improve this estimate.";
  const routing = row.selected.length > 1 ? `The ${policy.routePercent}% split beats the single-model plans.`
    : row.bestRoute ? `The ${policy.routePercent}% split costs ${dollars(decimal(row.bestRoute.cost))}/mo and does not beat this plan.`
    : `No qualifying ${policy.routePercent}% split reduces list cost with whole requests on both models.`;
  return [change, routing].join(" ");
}

// Explicit JSON-safe boundary. Currency leaves the engine as full-precision
// decimal USD. Counts and chart labels never pass through Number(bigint).
export function serializeReport(result: EngineReport, names: string[]) {
  return {
    policy: result.policy, checked: result.snapshot.checked,
    baseline: decimal(result.baseline), optimized: decimal(result.optimized),
    monthly: decimal(result.monthly), annual: decimal(result.annual),
    reduction: reduction(result.monthly, result.baseline),
    emptyCost: result.baseline === zero, efficient: result.alreadyEfficient,
    unresolved: result.qualityUnresolved, action: nextStep(result.monthly, result.alreadyEfficient),
    commitment: {
      percent: result.meterline.assumedPercent, monthly: decimal(result.meterline.additionalMonthly),
      cost: decimal(result.meterline.committedMonthlyCost),
    },
    contributions: contributions(result.contributions),
    lines: result.lines.map((row, i) => {
      const view = (q: Quote) => modelView(q, row.line.task);
      return {
        name: names[i]?.trim() || `Workload ${i + 1}`, input: row.line,
        current: view(row.incumbent), baseline: decimal(row.baseline),
        optimized: decimal(row.optimized), monthly: decimal(row.monthly),
        reason: row.reason, comparison: explain(row, result.policy),
        selected: row.selected.map(view), alternatives: row.alternatives.map(view),
        contributions: contributions(row.contributions),
      };
    }),
  };
}

export function analyze(draft: Draft) {
  const { valid } = validateDraft(draft);
  return valid ? serializeReport(optimizeWorkload(valid.workload, valid.policy),
    draft.lines.map(line => line.name)) : null;
}

export type Report = ReturnType<typeof serializeReport>;
export type LineReport = Report["lines"][number];
