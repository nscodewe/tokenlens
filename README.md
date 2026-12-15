# TokenLens

TokenLens is a planned LLM cost optimization platform. Day 1 provides the engineering foundation. The home page still displays the Next.js starter.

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

The repository includes Tailwind and shadcn/ui configuration, Lucide icons and Recharts dependencies, a class merging helper, and a tested Zod token-count schema. There are no provider calls, prices, cost estimates or dashboards.

## Planned work

See [ARCHITECTURE.md](ARCHITECTURE.md) for the proposed calculation and presentation flow. See [AGENTS.md](AGENTS.md) for contribution rules.
