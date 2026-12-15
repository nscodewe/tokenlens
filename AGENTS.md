<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## TokenLens engineering rules

- Use npm and include package-lock.json with dependency changes. Keep strict TypeScript enabled. Validate untrusted values with Zod before passing them to typed code.
- Keep routes thin and use Server Components by default. Isolate interactive charts in small Client Components. Keep shared UI in src/components/ui.
- Keep src/engine pure. Use deterministic arithmetic for every financial result, with explicit units, precision and rounding rules. Never delegate calculations to an LLM.
- Keep network and secret access in server-only services. Never put keys in NEXT_PUBLIC_ variables, client imports, serialized props, logs or fixtures.
- Require a source, effective date, currency and units before adding pricing records. Never invent data or claim unimplemented features.
- Test boundaries and failure cases beside the code. Run npm run lint, npm run type-check, npm test and npm run build before handoff.
