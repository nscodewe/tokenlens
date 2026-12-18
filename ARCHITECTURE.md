# TokenLens architecture

## Stack choice

Next.js App Router lets us prerender the landing page while keeping intake credentials in server routes in the same TypeScript project. React Server Components suit the mostly static preview. Tailwind and shadcn/ui let us share accessible styles and control markup without a dashboard template. Zod checks runtime inputs that TypeScript alone cannot verify.

## Current implementation

- `src/app` statically renders the landing page and analyzer shell. The root layout shares navigation, footer, metadata and Geist fonts. Tailwind v4 theme variables define a dark palette, with a darker action fill for white text.
- `components.json` maps shadcn/ui to the existing TypeScript aliases and selects Lucide. Components can be added individually as needed. `src/lib/utils.ts` combines conditional classes and resolves conflicting Tailwind utilities.
- `src/schemas/token-count.ts` accepts nonnegative safe integers only. Rejecting fractional, coerced and unsafe inputs protects count precision. Colocated Vitest tests use Node because validation needs no browser.
- `src/components/ui` holds the shadcn/ui card primitives and a shared link styled as a button. `src/components/landing` contains the page sections. Native disclosures handle keyboard interaction. The illustrative chart uses inline SVG and a text summary to avoid shipping chart code for static artwork.
- `src/data` holds the [pricing snapshot](PRICING_SOURCES.md) and [quality matrix](MODEL_TIERS.md). The pure `src/engine` modules consume these records and the schemas. The landing sample remains independent of the engine.

## Manual analyzer

The client editor restores `tokenlens.workloads` after hydration. The version 1 Zod envelope holds field strings, optional names and scenario settings. It allows blanks during editing and checks completed fields against the engine schemas. Invalid edits leave the last saved version in place. Missing storage permissions only affect persistence.

The live estimate calls the engine's baseline and tariff functions. Submission runs the full optimizer locally. The report adapter converts money into decimal USD strings at full precision and counts into strings where needed. Only bounded relative bar lengths use floating point. Recharts loads with the results and the exact signed amounts remain readable as text. The $50 and $1,000 boundaries use the original integer amounts.

The editor and report use URL fragments for local navigation. Copying a summary, inspecting pricing links and opening consultation guidance work locally. Saving is a separate, explicit action after the results appear.

## AI-assisted intake

The manual editor remains the default. The separate intake component holds unconfirmed lines in memory. The server derives a strict JSON schema from the same Zod validation used in the browser. The catalog constrains IDs and the workload schema checks provider, limits and numerical constraints. The model reports inferred keys per line. No model tools, prior conversations or pricing data are passed. See [PROMPTS.md](PROMPTS.md).

Only a confirmed review replaces draft lines, preserving advanced settings. The normal draft persistence and deterministic estimator then take over. Closing intake discards the raw text and unconfirmed fields. The server never writes descriptions to Redis or logs them. The request sets `store: false`. This is not a guarantee of zero provider retention.

## Intake safety

`POST /api/intake` accepts a JSON description only. The route is server-only and returns no-store responses. A 12,500-byte streaming ceiling accommodates JSON escaping of 2,000 UTF-16 units. Body reading has a three-second deadline. Six lines, 2,048 output tokens and 15 seconds bound one extraction. Each Redis request has 2.5 seconds. No automatic retries or redirects. A refusal, incomplete answer, invalid response, timeout or upstream error returns a generic reason and the existing manual draft.

1. Use [Vercel's trusted forwarding header](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for) only on Vercel. HMAC the address with a server secret. Ignore user-supplied forwarding headers on other hosts and share one bucket there. Use direct Vercel ingress, with no custom trusted proxy overwrites. Missing or malformed addresses also share the restrictive bucket.
2. Run [EVAL](https://upstash.com/docs/redis/sdks/ts/commands/scripts/eval) through [Upstash REST](https://upstash.com/docs/redis/features/restapi). One script admits at most five valid attempts per IP per fixed 60-second window starting with the first request. This permits corrections while limiting bursts. A 25-second lease allows only one active provider call per IP, expiring after crashes. The same script checks and charges the global UTC-day ledger before dispatch. A common Redis hash tag keeps the keys together. All monetary sums are exact integer pico-USD below 2^53 in Lua and bigint in TypeScript.
3. As checked 2026-12-18, [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) supports [structured output](https://developers.openai.com/api/docs/guides/structured-outputs). Use global Standard prices with default 30-minute cache writes. Reuse the registry's [rates](https://developers.openai.com/api/docs/pricing). Reserve even a full 1,050,000-token context at the long write rate plus all allowed output. (1,050,000 × $0.25 + 2,048 × $0.75) / 1,000,000 = **$0.264036**. This deliberately overstates normal requests and includes schema overhead without relying on a tokenizer estimate. At most 18 outstanding full reservations can coexist. When the next hold would exceed $5, return 429 without calling the model. Capacity returns on reconciliation or the next UTC day. The conservative bound can leave a small unspendable balance.
4. Use [reported token usage](https://developers.openai.com/api/docs/guides/prompt-caching) for reads, writes, other input and output. If write counts are omitted, price all non-reads as writes. A second script consumes a unique hold once and credits only the difference, even on invalid output with valid usage. Unknown charges, failed requests and interruptions get no speculative refund. A lost settlement acknowledgement cannot trigger a second credit. Fail closed on Redis errors.
5. Charge to the UTC reservation day. Avoid dispatch in the final 30 seconds or across a date change. Late settlement references the original ledger, retained for 48 hours after the latest hold. Hosts need synchronized clocks. Use **one dedicated key, one shared durable ledger, eviction disabled**, no manual key deletion, no alternate callers and no regional or priority premiums. Monitor provider changes and disable intake before changing rates, key scope or ledger. The application cap covers visitor model usage under these assumptions. It cannot control unrelated API clients, provider repricing, Redis data loss or hosting costs.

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

## Saving and sharing

```mermaid
flowchart LR
  Text --> Intake --> Review
  Review --> Editor
  Manual --> Editor
  Editor --> Engine --> Results
  Results -->|optional save| API
  API --> Redis
  Redis --> Verify[Run engine again]
  Verify --> RPC[Supabase transaction]
  RPC --> Reports
  RPC --> PrivateLeads
  RPC -->|optional| Resend
  Reports --> PublicPage
  Reports --> SocialImage
```

POST /api/reports accepts at most 64 KiB and 100 lines with a three-second body deadline. Redis allows five valid attempts per IP per ten minutes and three per normalized recipient per hour, enough for corrections while limiting repeated mail. IP trust follows intake. Only keyed digests enter Redis. A failed limit check blocks writes and sends. The server accepts no prices, client savings, names or AI text. It computes the CTA from verified savings and stores follow-up interest only with consent.

A restricted security-definer RPC inserts the versioned decimal-string snapshot and optional private lead atomically. Both tables have RLS with no client policies. Only the server can invoke the RPC or read the public projection. The public route validates the UUID and snapshot, never joins leads and never recalculates past figures. A random link is public, including its preview. Do not put sensitive values in workload statistics. Noindex discourages discovery but cannot prevent forwarding. Deleting a report as database owner cascades to its lead. Records persist until deleted.

Resend receives the recipient and canonical link after commit. Failed or ambiguous mail delivery preserves the link. A timeout during the transaction may leave an unconfirmed save. At 10,000 reports per day, cache immutable snapshots and images with deletion invalidation, move email to a transactional outbox with deduplicated retries, monitor delivery and database capacity, and add edge bot protection.

## Remaining work

Automated alert delivery and scheduling are future features.

The engine must remain independent of React, Next.js, network calls and environment state so identical inputs can be tested and reproduced offline.

The analyzer shows free results before optional email capture.
