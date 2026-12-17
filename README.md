# TokenLens

TokenLens is a free LLM cost optimizer in development for engineers and founders who pay for model APIs. The landing page lets visitors explore a sample report and compare four ways to reduce spend before the analyzer is available.

## Run locally

Use Node.js 22.18 or later in the 22.x line and npm. From the directory containing package.json, run `npm ci` and `npm run dev`. Open http://localhost:3000.

No environment values are required. The empty LLM_API_KEY in .env.example reserves a possible server-side integration. Keep real values in .env.local and out of Git.

## Checks

| Command | Purpose |
| --- | --- |
| npm run lint | Check Next.js and TypeScript conventions |
| npm run type-check | Generate route types and run strict TypeScript without emitting JS |
| npm test | Run Vitest once in Node |
| npm run build | Create the production build |

GitHub Actions runs the first three checks on pull requests and pushes to main.

## Current scope

The landing page at `/` includes four expandable examples and an FAQ. All figures are illustrative. `/analyzer` links back to the sample report and accepts no workload data.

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
