# TokenLens architecture

## Stack choice

Next.js App Router lets us prerender the landing page while keeping future intake and email credentials in server routes in the same TypeScript project. React Server Components suit the mostly static preview. Tailwind and shadcn/ui let us share accessible styles and control markup without a dashboard template. Zod checks runtime inputs that TypeScript alone cannot verify.

## Current implementation

- `src/app` statically renders the landing page and the `/analyzer` placeholder. The root layout shares navigation, footer, metadata and Geist fonts. Tailwind v4 theme variables define a dark palette, with a darker action fill for white text.
- `components.json` maps shadcn/ui to the existing TypeScript aliases and selects Lucide. Components can be added individually as needed. `src/lib/utils.ts` combines conditional classes and resolves conflicting Tailwind utilities.
- `src/schemas/token-count.ts` accepts nonnegative safe integers only. Rejecting fractional, coerced and unsafe inputs protects count precision. Colocated Vitest tests use Node because validation needs no browser.
- `src/components/ui` holds the shadcn/ui card primitives and a shared link styled as a button. `src/components/landing` contains the page sections. Native disclosures handle keyboard interaction. The illustrative chart uses inline SVG and a text summary to avoid shipping chart code for static artwork.
- `src/engine`, `src/data` and `src/services` are empty placeholders. Recharts and its React peer react-is are installed for future interactive charts.

## Planned architecture

1. Offer manual entry and plain-English intake. Use an LLM only to extract structured workload lines on the server. Validate the response with Zod, flag inferred values and let the visitor edit and confirm them before calculation. Keep manual entry available on failure.
2. Keep verified, dated pricing records with explicit currency and billing units in the data layer. Report missing rates explicitly.
3. Pass validated counts, task-specific quality tiers and rates into pure engine functions. Compute recommendations and costs deterministically. Use fixed-point or decimal arithmetic with documented rounding and boundary tests. Apply each eligible discount to the remaining applicable usage to prevent double-counting.
4. Render results in Server Components. Keep Recharts and browser interactions in small Client Components that consume already calculated values.

The engine must remain independent of React, Next.js, network calls and environment state so identical inputs can be tested and reproduced offline.

The planned analyzer will show free results before offering an optional email save. Public reports must exclude email and company name. The current landing page sends no LLM requests and accepts no workload or contact details.
