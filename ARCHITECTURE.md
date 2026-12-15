# TokenLens architecture

## Implemented on Day 1

- `src/app` retains the App Router starter. Tailwind v4 theme variables support shadcn/ui and follow the system color scheme.
- `components.json` maps shadcn/ui to the existing TypeScript aliases and selects Lucide. Components can be added individually as needed. `src/lib/utils.ts` combines conditional classes and resolves conflicting Tailwind utilities.
- `src/schemas/token-count.ts` accepts nonnegative safe integers only. Rejecting fractional, coerced and unsafe inputs protects count precision. Colocated Vitest tests use Node because validation needs no browser.
- `src/components/ui`, `src/engine`, `src/data` and `src/services` are empty placeholders. Recharts and its React peer react-is are installed for future charts.

## Planned architecture

1. App Router server entry points validate incoming usage with Zod. Server-only services handle external I/O and read secrets. Return only the fields the UI needs.
2. Keep verified, dated pricing records with explicit currency and billing units in the data layer. Report missing rates explicitly.
3. Pass validated counts and rates into pure engine functions. Use deterministic fixed-point or decimal arithmetic with documented rounding and boundary tests. No LLM may compute financial results.
4. Render results in Server Components. Keep Recharts and browser interactions in small Client Components that consume already calculated values.

The engine must remain independent of React, Next.js, network calls and environment state so identical inputs can be tested and reproduced offline.
