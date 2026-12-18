# TokenLens

TokenLens is a free LLM cost optimizer for engineers and founders who pay for model APIs. Enter your workload to compare models, caching, batching and routing at published rates.

## Run locally

Use Node.js 22.18 or later in the 22.x line and npm. From the directory containing package.json, run `npm ci` and `npm run dev`. Open http://localhost:3000.

Manual entry, the cost engine and tests work without credentials. For optional AI intake, copy `.env.example` to Git-ignored `.env.local`, set the following server variables, then restart Next.js. Use the host's encrypted server environment settings in production. Never use a `NEXT_PUBLIC_` prefix.

| Variable | Required for AI intake |
| --- | --- |
| OPENAI_API_KEY | Dedicated project key with Responses API access to GPT-6 Luna on global Standard pricing |
| UPSTASH_REDIS_REST_URL | HTTPS REST endpoint of a dedicated, persistent Upstash Redis database with eviction disabled |
| UPSTASH_REDIS_REST_TOKEN | REST write token for EVAL on that database |

Keep all deployments using the key on the same ledger. Deploy directly behind Vercel for per-IP enforcement. Other environments, including local development, share one restrictive bucket. Missing credentials, unavailable Redis or insufficient budget disable extraction and leave manual entry available. See [safety assumptions and limits](ARCHITECTURE.md#intake-safety) before enabling traffic.

## Checks

| Command | Purpose |
| --- | --- |
| npm run lint | Check Next.js and TypeScript conventions |
| npm run type-check | Generate route types and run strict TypeScript without emitting JS |
| npm test | Run Vitest once in Node |
| npm run build | Create the production build |

GitHub Actions runs the first three checks on pull requests and pushes to main.

## Current scope

The landing page at `/` includes an illustrative report. Open `/analyzer` and try the editable example, or use **Clear all** to start blank. Add a workload per task, adjust advanced settings and select **Analyze costs**. Review the alternatives and expand the strategy and source sections. **Edit workloads** returns to the form.

To try **AI-assisted**, select **Try example** or describe up to six tasks in 2,000 characters. **Extract workloads** sends only that description to the server and OpenAI. Do not include sensitive data. Check the amber **Inferred** labels, correct any fields and choose **Use reviewed workloads** to replace the manual lines. Switching back to **Manual** first discards the review. Nothing is calculated from an unconfirmed extraction. See [the full prompt and schema](PROMPTS.md).

Drafts stay in local browser storage when available. Avoid sensitive workload names on shared devices. Clearing removes the saved draft. A fresh visit without a saved draft starts with the sample. Copying a summary exports only the estimated totals and assumptions note. The results fragment is local. Choose **Create public link** or **Save and email link** to save a separate server-verified snapshot. Anyone with its URL can see model IDs, usage and estimated costs. Clearing the browser draft does not delete saved data.

## Deploy and enable saving

1. Import this repository into Vercel using the Next.js preset and Node 22. Use separate projects for production and preview data. Configure the two Upstash values above for saves even when AI is disabled.
2. Create a Supabase project. Apply [the migration](supabase/migrations/202612180001_reports.sql) once in the SQL editor as the project owner. Keep the Data API enabled for public only among the two report schemas. Never expose the private schema. Set `SUPABASE_URL` to the project HTTPS origin and `SUPABASE_SECRET_KEY` to a backend secret key (sb_secret format). No browser database key is needed.
3. Set `SITE_URL` to the canonical HTTPS deployment origin without a path (or http://localhost:3000 locally). Verify a sending domain in Resend and set `RESEND_FROM_EMAIL` to a bare sender address and `RESEND_API_KEY` to a sending key. Redeploy after configuration.
4. Analyze the example, save a link and check it in a private window. Test email with an address you control. Confirm the public page and its /image endpoint show the same monthly savings. Missing email configuration still allows saving. Without Supabase or Redis the local analyzer remains usable.

Consultation and price-watch requests are opt-in leads for manual follow-up. There is no automated booking or price monitoring.

The offline TypeScript engine validates workloads, compares 19 model endpoints and reports independent savings separately from Meterline's hypothetical commitment. It has no network or API key dependency. See [tariffs](PRICING_SOURCES.md), [quality judgments](MODEL_TIERS.md), [engine usage](ARCHITECTURE.md#engine-contract) and [tests](TESTS.md).

See [LANDING_COPY.md](LANDING_COPY.md) for the landing page text and a clearly marked mock social proof block for review. Provider marks come from [Lobe Icons](https://github.com/lobehub/lobe-icons) and are included with their [license](public/providers/LICENSE.txt).

## Decisions

1. We show the cost comparison before asking for any information. Visitors can inspect the format immediately, though the example cannot predict their own savings.
2. We use a static SVG for the sample trend. It loads without a chart runtime and gives up point-by-point tooltips. A text summary describes the comparison.
3. We use native disclosures for the opportunities and FAQ. They keep keyboard interaction available without extra JavaScript, at the cost of less control over transitions.
4. We use a darker shade of indigo on primary buttons so white text stays legible. The original primary color remains in the brand mark and accents.
5. We keep the mocked social proof in the copy document. The page has fewer trust signals, but visitors can evaluate the report without mistaking a fictional example for a customer endorsement.

## Planned work

See [ARCHITECTURE.md](ARCHITECTURE.md) for the calculation flow and planned integration. See [AGENTS.md](AGENTS.md) for contribution rules.
