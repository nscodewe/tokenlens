# TokenLens architecture

## Stack choice

Next.js App Router lets us prerender the landing page while keeping future intake and email credentials in server routes in the same TypeScript project. React Server Components suit the mostly static preview. Tailwind and shadcn/ui let us share accessible styles and control markup without a dashboard template. Zod checks runtime inputs that TypeScript alone cannot verify.

## Current implementation

- `src/app` statically renders the landing page and analyzer shell. The root layout shares navigation, footer, metadata and Geist fonts. Tailwind v4 theme variables define a dark palette, with a darker action fill for white text.
- `components.json` maps shadcn/ui to the existing TypeScript aliases and selects Lucide. Components can be added individually as needed. `src/lib/utils.ts` combines conditional classes and resolves conflicting Tailwind utilities.
- `src/schemas/token-count.ts` accepts nonnegative safe integers only. Rejecting fractional, coerced and unsafe inputs protects count precision. Colocated Vitest tests use Node because validation needs no browser.
- `src/components/ui` holds the shadcn/ui card primitives and a shared link styled as a button. `src/components/landing` contains the page sections. Native disclosures handle keyboard interaction. The illustrative chart uses inline SVG and a text summary to avoid shipping chart code for static artwork.
- `src/data` holds the [pricing snapshot](PRICING_SOURCES.md) and [quality matrix](MODEL_TIERS.md). The pure `src/engine` modules consume these records and the schemas. The landing sample remains independent of the engine.

## Manual analyzer

The client editor restores `tokenlens.workloads` after hydration. The version 1 Zod envelope holds field strings, optional names and scenario settings. It allows blanks during editing and checks completed fields against the engine schemas. Invalid edits leave the last saved version in place. Missing storage permissions only affect persistence.

The live estimate calls the engine's baseline and tariff functions. Submission runs the full optimizer locally. The report adapter converts money into decimal USD strings at full precision and counts into strings where needed. Only bounded relative bar lengths use floating point. Recharts loads with the results and the exact signed amounts remain readable as text. The $50 and $1,000 boundaries use the original integer amounts.

The editor and report use URL fragments for local navigation. Copying a summary, inspecting pricing links and opening consultation guidance work locally. There is no report identifier, external submission or email collection.

## Engine contract

```mermaid
flowchart LR
  W[Workload and assumptions] --> V[Zod validation]
  M[Model limits and tariffs] --> V
  V --> Q[Eligible models by task and context]
  T[Task quality tiers] --> Q
  Q --> P[Incumbent, replacement and split traffic]
  P --> C[Price each pool with eligible batch and cache rules]
  M --> C
  C --> R[Lowest qualifying spend per line]
  R --> S[Independent savings]
  R --> D[Separate Meterline scenario]
```

```ts
import { optimizeWorkload } from "./src/engine/optimizer";
import { formatUsd } from "./src/engine/money";

const report = optimizeWorkload({
  lines: [{
    provider: "openai", modelId: "gpt-6.3-astra",
    monthlyRequests: 1000, avgInputTokens: 2000, avgOutputTokens: 500,
    task: "chat", quality: "economy",
    repeatedPrefixPercent: 0, batchEligiblePercent: 0,
  }],
});
formatUsd(report.monthly); // "35.75"
```

The entry point parses unknown input and throws a ZodError on invalid data. Each of 1–100 lines represents homogeneous requests. Use whole safe integers for average billable counts, including reasoning output, and 0–100 percentages with at most two decimal places. Split traffic into separate lines for different prompt lengths, especially across price thresholds. Averages cannot establish whether every individual request fits. Context limits use decimal K and M where providers only give rounded labels. A null output cap means the shared context limit is enforced and any additional cap needs confirmation.

### Accounting order

1. Use the original model's uncached, synchronous rate for all requests. This is a list-price reference. Existing discounts or implicit hits can make a real invoice lower. Select the price band from total input before considering cache hits.
2. Price each qualifying replacement on the same counts. Also evaluate routing part of the workload to a cheaper model, keeping the remainder on the incumbent. Both routes must satisfy the full quality floor. The two choices are mutually exclusive. A routed plan can be useful for staged adoption even if a full switch costs less.
3. Within each destination compare ordinary service with batching the eligible share. Floor the batch request count per destination. Evaluate cache reuse separately for online and batch requests, using the corresponding tariff only where verified. Charge suffixes and output normally. Apply cache savings only when reads, misses including writes, and any storage together cost less than uncached prefixes. Each pool can decline caching. No cross-line reuse is assumed.
4. Select the cheapest evaluated plan. Ties keep the existing model, then prefer a single destination and ordinary service. Alternatives are ranked comparisons and may be more expensive. If the incumbent misses the floor and no cheaper qualifying plan exists, keep baseline spend for accounting, flag unresolved quality and return no selected recommendation.
5. Attribute the change in list spend to replacement or routing, then the batch discount, then net caching. A negative replacement contribution is a list-price increase offset by other savings. The four signed amounts sum exactly to independent monthly savings. Multiply by 12 for an unchanged-volume, unchanged-rate annual run rate. Separately show 20% of remaining optimized charges as the fictional committed-capacity benefit.

### Assumptions and precision

Pass overrides in the second argument. Defaults are scenarios, not measured hit rates or workload claims.

| Field | Default | Rationale |
| --- | --- | --- |
| routePercent | 25 | Test a minority of routine requests while keeping most traffic on the current model. No classifier is run. Floor to whole requests. |
| cacheHitPercent | 80 | Illustrate frequent reuse with some eviction. Floor hits after one cold request per pool, or two for a partly shared DeepSeek prompt. Short-lived caches require requests close together. |
| storageHours | 720 | One explicit Flash-Lite cache held for 30 days. All online requests reference this same prefix. Storage replaces the opportunistic hit model. Use 1–744 whole hours. |
| deepSeekPeriod | peak | Higher-price sensitivity case. Run again with offPeak for the lower-price case. No scheduling mix is inferred. |

Money is bigint in trillionths of a US dollar. Decimal per-million rates are accepted to five decimal places so even the 20% commitment is exact. Round only at display using `formatUsd` (half up, default two decimals). Serialize bigint fields as decimal strings at a future transport boundary. The engine assumes unchanged token counts across tokenizers, ordinary text, no tools, retries, taxes, free quotas, custom contracts or regional surcharges. It evaluates the stated split and eligible batch share, not every possible split or arrival schedule.

## Planned architecture

1. Offer manual entry and plain-English intake. Use an LLM only to extract structured workload lines on the server. Validate the response with Zod, flag inferred values and let the visitor edit and confirm them before calculation. Keep manual entry available on failure.
2. Pass confirmed workload lines to the engine above. Report missing rates explicitly.
3. Reuse the report presentation data when adding saved reports and a separate sanitized public view.

The engine must remain independent of React, Next.js, network calls and environment state so identical inputs can be tested and reproduced offline.

The analyzer shows free results. Any future email save must be optional and appear after results. Public reports must exclude email and company name.
